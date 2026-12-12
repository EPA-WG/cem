> Historical ledger, archived 2026-12-11. Counts, tool limitations and next steps
> below describe earlier checkpoints and are superseded by the
> [current coverage ledger](mw10-coverage-review.md). Unfinished historical entries
> do not reopen completed work. Raw evidence remains unchanged.

# MW-10 coverage review

Reviewed 2026-12-06 against source and local evidence at `878a49e2`.
**MW-10 remains open.** Native enlarged-text navigation now has registered probes
for every playground HTML page, but that does not supply the missing explicit
text-spacing, coarse-pointer interaction or target-spacing coverage. This review
changes documentation only; no new browser acceptance run or production change
is claimed. Supplemental tooltips and super-compact sizing remain unchanged.

## Subsequent field/choice verification

The [text-spacing interaction batch](text-spacing-fields-evaluation.md) now passes
1,344 conditions on 16 additional pages, and refreshes the original five-state
geometric sample with current text-edge measurements. Explicit spacing geometry
now covers 20 distinct pages; 102 remain outside that matrix. Spacing interaction
coverage is established for the 16 field/choice pages. The subsequent
[target/pointer pilot](target-spacing-fields-evaluation.md) added bounded
Light-theme measurements and identified demo spacing and native-editing findings.
The historical inventory and report-schema limitations below describe the review
snapshot, not the refreshed results. MW-10 remains open.

The approved [demo-gap follow-up](target-spacing-demo-repair.md) now completes
2,688 closed-page geometric conditions on the 16 field/choice pages, with no
non-link candidates outside unchanged canonical select rows and no document
width overflow. Together with the original sample, full-theme closed-page target
geometry reaches 20 pages; 102 remain unsampled. The Light/coarse pointer batch
has 191 passes and one Chromium native-editing failure across 192 conditions.
Script-free copies reproduce the editing problem, so no shared caret workaround
is introduced. The subsequent [full-theme pointer matrix](field-choice-pointer-matrix.md)
now records all 2,688 planned outcomes: 2,681 pass and seven Chromium coarse-input
textarea edits fail at 320px. Both Firefox profiles pass. All 672 open-popup
observations fit the document width; 224 spacing candidates remain in canonical
select rows. Collection is complete, but native-editing acceptance and physical
touch confirmation remain open. The subsequent [surface batch](surface-spacing-pointer-evaluation.md) passes
1,008 text-spacing and 1,008 pointer conditions on those six pages, including
open-state measurements and restoration. Explicit spacing/target geometry now
covers 26 pages; 96 remain. Surface target-spacing candidates remain findings:
2,856 closed targets and 112 nonmodal close-button observations. The subsequent [demo-gap repair](surface-gap-review.md) clears all 2,100 closed
non-link conflict observations; 756 inline-link candidates remain. All 9,744
compared super-compact control heights are preserved. The accepted
[canonical dialog repair](canonical-dialog-spacing-evaluation.md) now clears the
open close-button conflicts in all 672 dialog observations, preserves 560
super-compact open-target heights and passes 1,008 pointer plus 1,008 spacing
conditions. The subsequent [collection repair and verification](collection-spacing-pointer-evaluation.md)
passes 1,008 spacing and 1,008 pointer conditions on fieldset/list/suggestions
pages after approved demo-table wrapping. All 30,912 control restorations and
840 open spacing observations pass; 244 compared super-compact control heights
are unchanged. Explicit spacing/target geometry now covers **32 pages; 90 remain**.
The collection batch retains 756 property-control and 2,016 inline-link closed
spacing candidates, plus 224 canonical select-row candidates. These remain
geometric findings, not waived assertions or automatic conformance failures.
Physical input acceptance remains separate.

The [date/time/range batch](picker-spacing-pointer-evaluation.md) subsequently
passes 1,008 pointer and 1,008 text-spacing conditions on six more pages, including
42,336 exact control restorations and 672 open states per matrix. Approved
full-width demo wrappers restore paired slider thumb access without changing
canonical sizing; 504 native thumb hit observations retain canonical diameters.
That batch brought dedicated coverage to **38 pages; 84 remained**. The batch retains
3,990 closed non-link candidates, 2,352 link candidates and 560 canonical open
time-row candidates for separate ownership/exception review. Native thumb
adjacency and physical touch dragging are not proven by the rectangle inventory.

The subsequent [picker demo-gap repair](picker-demo-gap-review.md) passes both
840-condition changed-page matrices, clears all 3,990 closed non-link candidates,
and preserves 9,520 super-compact control heights and 5,712 open-target heights.
All 37,128 control restorations and 672 open states per matrix pass. Link and
canonical time-row candidates remain separate; dedicated coverage stays at 38/122.

The [navigation-family batch](navigation-spacing-pointer-evaluation.md) subsequently
passes 1,344 pointer and 1,344 text-spacing conditions, including 70,896 exact
control restorations and 1,344 changed states per matrix. Demo table wrapping and
approved retained-label wrapping resolve narrow text failures; measurement now
honors nested density boundaries and scroll-reachable text. All 900 compared pilot
super-compact native-control heights are unchanged. Dedicated coverage now reaches
**46 pages; 76 remain**. The 868 demo-control, 3,584 component-row and 2,520 link
candidates require separate ownership/exception review.

The [navigation demo-gap repair](navigation-demo-gap-review.md) subsequently clears
all 868 property-control candidates across 672 pointer and 672 text-spacing
conditions. All 19,488 control restorations and 672 changed states per matrix pass;
5,152 closed-state and 5,040 expanded-state native heights are unchanged under
super-compact page profiles. Canonical row/link classifications remain open.

## Inventory and evidence boundaries

There are **122 HTML playground pages**: 59 component property/gallery pairs,
the release bundle, the index, and LTR/RTL menu-navigation pages. Comparing the
native runner's fixture sources with the filesystem finds 122 distinct pages,
with no missing or extra pages. The separate opened-menu fixture is another
state of an existing gallery, not another HTML page. Registration is not a fresh
all-page test pass; the family evaluations retain their individual acceptance
runs and limitations.

At the review snapshot, both dedicated geometry runners admitted only:

- `cem-bundle`;
- `cem-action-gallery`;
- `cem-icon-button-gallery`;
- `cem-menu-item-gallery`, plus its separately opened nested-menu state.

That is **five fixture states on four pages**. The other **118 page compositions**
have no coverage in those two dedicated matrices: all 59 property pages, the
other 56 galleries, the index, and both menu-navigation pages. Some of their
components appear in the bundle; this is useful sampled component evidence,
not coverage of those pages' controls, adjacency, states or wrappers.

| Area | Existing evidence | Remaining coverage |
| --- | --- | --- |
| Native enlargement and keyboard behavior | Component-family evaluations, ending with source-editor, workspace and index; 200%/400% page zoom and 200% Firefox text resize across themes/densities. | Keep this evidence. Native runs assert fine-pointer media and do not inject text-spacing overrides. They cannot close the rows below. |
| Explicit text spacing | 420 spacing observations within the 1,680-condition five-state matrix: Chromium/Firefox, fine/coarse emulation, seven theme/system-scheme configurations, three densities. | Extend to the other 118 pages and exercise interactions while overrides remain active. Refresh the original sample with the current measurement schema and current production code. |
| Coarse-pointer target geometry | 420 target-matrix conditions across five states, including both fine and coarse emulation, at 1280 × 900. | Measure remaining page compositions and relevant open states, including 320px layouts; record actual pointer/hover media. |
| Target-floor regression | Seven component types in the focused adjacent-control fixture; canonical/inherited floors, glyph preservation, forced colors and native label activation. | This bounded regression is not a whole-library target/spacing inventory. Keep it alongside broader composition measurements. |
| Pointer activation and hit areas | Focused label/chip/field checks and sort activation; rectangular target/label areas and spacing circles in the sample. | Add representative emulated touch activation, hit-testing, popup dismissal and scrolling for new batches. Review rounded/clipped/occluded areas and disconnected label rectangles contextually. |
| Hybrid/unknown input and physical devices | Canonical compact fallback is defined; current geometry runners use `hasTouch=false/true`, not a verified hybrid/unknown device matrix. | Keep this unverified. Physical keyboard/touch, platform popup behavior and assistive technology remain MW-11 work; record actual media on an appropriate host. |

## Raw-report reconciliation

The following checks read existing artifacts; they do not rerun browsers:

1. `target-composition-2026-12-04/observations.json` contains **420 conditions,
   16,968 target observations and zero recorded rectangular spacing conflicts**.
   Both pointer profiles and all three densities are present. The probe includes
   native labels but excludes page chrome and, outside the bundle, targets not
   inside authored demo regions. It also excludes disabled/inert/hidden targets.
2. Combine the four 336-row reports `text-reflow-{bundle,action,menu,menu-open}-2026-12-04`
   with the four 84-row reports `icon-overflow-{chromium,firefox}-{fine,coarse}-2026-12-05`.
   The result has **1,680 distinct browser/fixture/theme/system-scheme/density/
   pointer/stress combinations**, including **420 spacing** and **420 reflow320**
   rows. The repaired icon reports replace the earlier failing icon results;
   they are not added as duplicate coverage.
3. Each of those five states has 84 spacing rows, with zero document-width
   overflow and zero recorded non-code clipping conditions. However, **336 of
   the 420 spacing rows have no `textEdges` field**: only the repaired icon matrix
   uses that later schema. Absence is unknown, not zero. Older summaries must not
   be upgraded to current text-range containment evidence.
4. The loaded-font icon follow-up adds **336 observations, including 84 spacing
   rows**, for that same gallery with successful Material Icons/Font Awesome
   delivery. It adds a delivery configuration, not more pages. Target-spacing
   reports still use unavailable-font/fallback rendering; loaded-font text/reflow
   results do not calculate target-circle spacing.

Raw artifacts live under ignored `dist/reports/`; the tracked evaluations retain
results and commands: [target spacing](target-spacing-evaluation.md),
[text/reflow](text-reflow-evaluation.md), [native zoom](native-zoom-evaluation.md),
and [completed family history](../../../docs/archive/todo-completed-mw10-2026-12-06.md).
The initial `text-reflow-results-2026-12-04.json` includes pre-repair failures;
it is not the final repaired aggregate. Keep before/after evidence distinct.

## What the current tools do not prove

The spacing runner applies line height 1.5, letter spacing .12em, word spacing
.16em and paragraph-end spacing 2em at 1280px. It validates a paragraph's computed
values and collects geometry. It does **not** run the enlarged interaction probes
under those overrides. Menus are opened before stress, rather than opened,
navigated and dismissed after applying spacing. Native zoom and synthetic font
doubling are separate stresses and do not substitute for this coverage.

The text scanner walks DOM text and clipping ancestors. It does not establish
native input-value/placeholder readability, selection/caret usability, sibling
occlusion or top-layer painting. Local source scrollers and two-dimensional
comparisons need their existing specific scrolling/containment checks; they are
not blanket exclusions for lost text.

The target runner compares rectangles and centered 24px spacing circles at a
wide viewport. It records border radius and clip paths but does not classify real
hit shapes or exceptions. It does not run that spacing calculation at 320px or
under text-spacing overrides. Its successful exit does not assert zero conflicts
for every target: the dedicated sort-header checks do, while other findings are
reported for review. New batches need explicit reviewed findings or assertions,
not an inference from process exit alone.

These are historical samples from December 4–5, followed by additional component
and demo repairs. Preserve their accepted results without presenting them as a
fresh current-tree whole-library pass. No new product failure was established by
this coverage review.

## Recommended next batches

The [choice-select geometry follow-up](choice-select-popup-geometry.md) completes
all 504 pointer and 504 text-spacing conditions. Its two pre-existing validation
fixtures are now repaired, with 39 related stories passing. The date/time/range follow-up is also complete; pre-render error propagation
remains a separate runtime follow-up.

1. **Isolate Firefox storage publication, then reconcile remaining exceptions.**
   The [REM sizing review](wide-toolbar-rem-review.md) diagnoses unchanged tokens
   with late control-width growth forcing another heading line. Its two-row
   candidate passes 64 cases and 128 native size comparisons, including REM
   scaling. The owner approved adoption; see the
   [shipped wide-header verification](wide-toolbar-adoption.md) for the repair
   and separately retained pre-render timeouts. No further header-layout
   decision is pending for the captured width-allocation issue.
   The [narrow-toolbar review](narrow-toolbar-layout-review.md) recommends three
   explicit rows below the existing 40rem breakpoint. Its candidate is served
   only by diagnostics in the original review. The owner approved the extra
   vertical space in compact demos; see the
   [shipped-layout verification](narrow-toolbar-adoption.md) for implementation
   and its bounded acceptance evidence. A 641px Chromium case in the unchanged
   wide flex layout shifts content 40px as the heading gains a line; stop for
   that distinct layout decision instead of widening the approved breakpoint.
   The approved [page-owned header composition](index-header-composition-verification.md)
   is implemented: 168 settled configurations, unchanged native control sizes,
   24 startup navigations, eight stories and six source/package previews pass.
   Full startup stability remains open. A blocked dropdown exposes closed-menu
   content before its popup surface exists, causing 190px movement in the captured
   sequence. The approved [canonical inert-payload repair](theme-switch-inert-popup-verification.md)
   addresses that mechanism with blocked-registration and native-selection
   regressions. Keep narrow normal-density wrapping and Firefox external-storage
   publication as distinct follow-ups.
   Native-menu passes do not close the storage failure. Retain raw failures;
   do not restart completed family matrices without a change or attributed failure.
   The [workspace diagnosis](workspace-coarse-touch-diagnosis.md) reproduces collapsed
   Ctrl+A selection and concatenation without CEM: live/snapshot Chromium gallery
   each fails 6/6; the primary native matrix records 24 Chromium failures and 156
   exact replacements, including all 90 Firefox controls. All 180 initial native
   outcomes repeat with post-dispatch capture. No precise engine mechanism or
   physical-touch conclusion is claimed.
   The approved [workspace deliberate-touch profile](workspace-deliberate-touch-verification.md)
   passes **168/168 conditions**, with 5,544 changed states, 3,612 taps and 1,764
   unchanged initial control/label comparisons. It has separate labels/paths;
   136 retained files remain unchanged. Preserve the original **79 workspace
   failures**, **17 post-gap coarse-gallery failures**, and separate keyboard/
   popup passes. Native selection, default timing, tooltips and super-compact
   sizing remain unchanged. Browser/physical-device follow-up stays open.
2. **Classify exceptions and close the coverage ledger.** Distinguish intentional
   scroll regions, inline/projected controls and actual hit areas. Workspace
   hit-testing passes all 168 conditions, but its 672 canonical proximity-only
   row pairs remain spacing-policy exceptions, not conformance passes. Record
   supported checks and explicit remaining device limitations. Reconcile current
   evidence before closing MW-10, then continue MW-11 supported-host WebKit and
   physical-device/AT acceptance.

The choice-select geometry decision is resolved and its changed-page matrices pass. Preserve
[canonical coupling ownership](../../cem-theme/src/lib/tokens/cem-coupling.md#60-explicit-desktop-density-policy):
compact uses the precise-pointer gate; super-compact keeps zero zone/guard/halo
minimums on every modality. Do not enlarge super-compact controls or remove
supplemental tooltips to make measurements pass. If a measured failure requires
a new token, spacing, density or interaction policy, stop for that concrete
owner decision before changing production behavior.
