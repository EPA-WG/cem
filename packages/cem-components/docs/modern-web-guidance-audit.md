# CEM component web audit — 2026-11-15

Source baseline: `ffea182d3681d3d3d163259c789d627d98a9a835` on `develop`, plus
the fixes recorded below. Scope: all **59** canonical declarations and their
colocated stories. This is a source/contract and automated-browser audit, not a
WCAG conformance declaration or physical assistive-technology acceptance.

## Method and authority

Applied the repository's [modern-web-guidance skill](../../../.agents/skills/modern-web-guidance/SKILL.md),
version `2026_11_09-5bcc021b`: searched `build accessible form controls` and
`navigate composite widgets`, listed the catalog once for the broad audit, then
retrieved the guides below. Reviewed rendered-owner markup, scoped CSS and
relevant shared capability/contract boundaries. Ran all colocated stories and
the shared declarative, style, state-matrix and publication gates. The matrix
links directly to each declaration and executable story module; a passing story
count means the existing assertions passed, not that every guide recommendation
has a test. Open findings are in [TODO](../../../docs/todo.md).

Guides reviewed:

- Disciplines: `html`, `css`, `accessibility`, `color`, `forms`, `web-components`,
  `security`, `css-layout`, `design-token-reactivity`, `motion`, `performance`.
- Patterns: `checkbox`, `switch`, `slider`, `progress`, `progress-ring`, `tabs`,
  `accordion`, `menu`, `app-menus`, `interest-triggered-tooltips`,
  `responsive-table`, `sortable-table`, `persistent-toast-notifications`, `icons`,
  `search-hidden-content`, `dialog`, `viewport-aware-dropdowns`.

The governing implementation constraints remain [declarative CEM](../../../docs/declarative-ui-principle.md),
[component conventions](conventions.md), [accessibility](accessibility.md),
[native retained CSS](../../../docs/scoped-css-module-maps.md), and
[canonical theme ownership](../../cem-theme/src/lib/tokens/index.md#core-cem-principles).
Guidance is applied to the actual native/ARIA owner, including runtime-applied
attributes; inspecting only the custom-element host gives misleading results.
For example, text fields use a form-associated host through shared
`form-control`, while checkables and authored picker/range inputs retain native
form ownership. Light DOM is intentional; no Shadow DOM conversion is needed.

## Findings and decisions

For current MW-10 and MW-11 evidence use the [family ledger](mw10-coverage-review.md)
and [browser support and refusal matrix](mw-browser-acceptance.md). The original
chronology below retains earlier counts, gaps and proposed work. Only the
[active checklist](../../../docs/todo.md#component-web-audit-and-runtime-coupling)
defines remaining work.

| ID | Priority / state | Evidence, implication and next action |
| --- | --- | --- |
| MW-01 | Fixed | Passive `cem-chip` emitted `aria-label` on an otherwise generic span. Removed that unsupported naming attribute without inventing a role or tab stop; visible slot/fallback text remains. Checkable chips retain their named native toggle button. The `accessibility` guide and [WAI-ARIA generic role](https://www.w3.org/TR/wai-aria-1.2/#generic) prohibit author naming on this role. |
| MW-02 | Fixed | Text-mode `cem-media-preview` had a focusable, scrollable `pre` with an accessible-name attribute but no nameable region role. Added `role="region"`; worker/fallback stories query the named role, preserve exact hostile literal text, and retain focus/node identity after label changes. Text mode also handles plain output, so it does not falsely mark every payload as computer code. The `html` guide requires a named region for scrollable code blocks. |
| MW-03 | Resolved follow-up | `cem-menu-item` now emits native button/link semantics. The shared menu controller owns composite roles, synchronizes nested mode changes and releases its role/tab-stop and popup claims on native mode, removal and transfer. Source-backed worker/fallback plays cover native queries, trusted keys, open-menu mode changes, focus, rerenders, disconnect/reconnect and reparenting. See the [closure evidence](#mw-03-native-and-composite-menu-role-closure) and [role contract](component-reference.md#menu-role-ownership). |
| MW-04 | Resolved follow-up | Removed the invented “Icon action” name, forwarded `aria-labelledby` to the native button/link, and added bounded shared missing-name warnings with repair/disposal. Visible content supplies native names when no explicit name is provided. The compatibility change and diagnostic limits are documented in the [icon-button contract](icon-button-contract.md#missing-name-diagnostics); see [closure evidence](#mw-04-icon-control-naming-closure). |
| MW-05 | Design defined | The [native table design](native-table-design.md) assigns table and header semantics to native elements and keeps sort requests separate from committed row order and announcements. Current ARIA-wrapper callers retain their contract while the native binding, keyed rendering, migration and spoken verification are tracked in the [checklist](../../../docs/todo.md#component-web-audit-and-runtime-coupling). |
| MW-06 | Resolved follow-up | Horizontal tabs use a single scrollable row with visual-direction arrows and local focus reveal. The active panel adds a tab stop when empty or when meaningful static content comes first. The shared capability retains manual activation, disabled skipping, stable IDs and projected controls. See the [tabs contract](tabs-contract.md). |
| MW-07 | Resolved follow-up | The string-valued fields generate explicit labels and forward native editing hints and accessible names. The host remains the single form owner. The verification covers an external form, native reset and constraint validation. See the [field contract](field-controls-contract.md). |
| MW-08 | Resolved (2026-12-04) | Author-description precedence is fixed (2026-12-04): existing `aria-describedby`/`aria-description` is exclusive, including empty values; later edits release only controller-owned IDs. Bounded equal-name deduplication is implemented; the accepted policy retains supplemental/manual help and never synthesizes trigger names. Nested-menu checks cover concurrent hints, Escape, focus, touch-event non-interception and cleanup. The accepted concurrent Escape rule dismisses the focused control’s tooltip before unrelated pointer hints; root registrations are released on disconnect. Cross-browser delivery acceptance is recorded in TODO. |
| MW-09 | Resolved follow-up | The accepted [native-control assessment](native-control-evaluation.md) retains disclosure/switch behavior and migrates expansion headings to native h1–h6 plus spinner semantics to a normalized native progress node. Structural-wrapper retagging preserves descendant identity, focus and styles; the SVG and canonical theme remain intact. Source/package/browser acceptance is recorded in TODO. |
| MW-10 | [Measurement and outstanding acceptance](mw-browser-acceptance.md#layout-profiles) | Canonical super-compact density intentionally sets the coupling floor and block padding to zero on every input modality. That is not proof of the guides' 24px target/spacing exception or larger touch-target recommendations. Measure actual adjacent targets, overflow, 200% text sizing, text spacing and 320px reflow in all themes/densities. Preserve this explicit owner policy; any new density or spacing decision belongs to canonical tokens, not local component defaults. [Target/spacing evaluation](target-spacing-evaluation.md) now records the theme/density/pointer matrix, the accepted canonical-floor repair, the bundle sort-header column-layout repair and the retained projected-target spacing inventory; [Text/reflow evaluation](text-reflow-evaluation.md) records 1,680 conditions and the shared demo-prose wrapping repair. The 2026-12-05 icon-content wrapping repair clears the 200% page overflow and missing-font 320px link clipping in all 336 repeated icon-button conditions, preserving 28 super-compact baseline configurations. The loaded-font follow-up verifies another 336 conditions with successful Material Icons/Font Awesome delivery and no non-source clipping or page overflow. [Native resize/zoom evaluation](native-zoom-evaluation.md) completes 1,680 conditions without document overflow and preserves 105 super-compact reset configurations. [Enlarged-text keyboard/editing evaluation](enlarged-interaction-evaluation.md) records the shared popup fallback repair: all 105 enlarged-menu conditions pass, all 525 menu focus observations are fully visible, and 21 super-compact resets match. The [Firefox focus-clearance follow-up](firefox-focus-evaluation.md) diagnoses stable partial native scrolling and applies page-owned clearance with full-control containment checks. The [MW-10 coverage review](mw10-coverage-review.md) reconciles native fixture registration for all 122 HTML pages with explicit text-spacing/target measurements on only four pages (five states). The subsequent [field/choice spacing batch](text-spacing-fields-evaluation.md) passes 1,344 interaction conditions on 16 pages and refreshes the original geometric sample with current text-edge reporting. Explicit spacing measurements now cover 20 pages (102 remain); the subsequent [target/pointer pilot](target-spacing-fields-evaluation.md) adds Light-theme target measurements on the same 16 pages at 1280px/320px. Target geometry now reaches 20 pages (102 remain unsampled), while full-theme family interaction acceptance remains open for the Chromium coarse-input editing failure and remaining pointer/open-state checks. The approved [demo-gap repair and native-touch diagnosis](target-spacing-demo-repair.md) completes 2,688 closed-page geometry conditions, clears demo-owned non-link conflicts and retains canonical rows. The Light/coarse pointer batch records 191 passes and one native-editing failure; script-free reproduction is retained. Physical-device acceptance remains open. The [full-theme pointer matrix](field-choice-pointer-matrix.md) completes 2,688 outcomes: 2,681 pass and seven Chromium coarse-input textarea edits fail at 320px; both Firefox profiles pass. All 672 open-popup observations fit the document width, with 224 preserved canonical-select spacing candidates. Native-editing acceptance stays open; the [surface spacing/pointer batch](surface-spacing-pointer-evaluation.md) now passes 1,008 spacing and 1,008 pointer conditions on those six pages. Explicit spacing/target geometry reaches 26 pages (96 remain); 2,856 closed-target and 112 nonmodal close-button spacing candidates remain for ownership review. Supplemental tooltips and zero super-compact floors are unchanged. The [surface demo-gap repair](surface-gap-review.md) clears 2,100 closed non-link conflicts across 1,008 geometry conditions, preserves 9,744 compared super-compact heights and passes 144 pointer plus 144 spacing conditions. Canonical ownership was subsequently accepted and the [dialog boundary repair](canonical-dialog-spacing-evaluation.md) now clears all open-dialog spacing candidates across 672 observations. All 1,008 pointer and 1,008 spacing conditions pass; 560 super-compact open-target heights are preserved. The [collection table-wrapping repair](collection-spacing-pointer-evaluation.md) completes 1,008 pointer and 1,008 spacing conditions, including 30,912 control restorations; 244 compared super-compact heights are unchanged. Explicit spacing/target geometry covers 32 pages (90 remain). The [collection demo-gap follow-up](collection-demo-gap-review.md) clears 756 closed non-link candidates. The approved [choice-select geometry repair](choice-select-popup-geometry.md) resolves the exposed popup overflow and passes all 504 changed-page pointer and 504 text-spacing conditions, preserving 3,136 super-compact control heights and 168 open-target heights. The two baseline validation fixtures now declare their required payload contract and the related 39-story set passes. The [date/time/range batch](picker-spacing-pointer-evaluation.md) now passes 1,008 pointer and 1,008 text-spacing conditions, including 42,336 control restorations and 672 open states per matrix. Approved demo-owned slider width restores native thumb access while preserving canonical diameters. Dedicated coverage reaches 38 pages (84 remain). The [picker demo-gap repair](picker-demo-gap-review.md) now clears all 3,990 closed non-link candidates across 840 pointer and 840 text-spacing conditions, preserving 9,520 super-compact control heights and 5,712 open-target heights. The [navigation-family batch](navigation-spacing-pointer-evaluation.md) now passes 1,344 pointer and 1,344 text-spacing conditions, with 70,896 exact control restorations and 1,344 changed states per matrix. Approved demo wrapping, nested-density calibration and scroll-reachable text classification preserve canonical sizing. Dedicated coverage reaches 46 pages (76 remain). The [navigation demo-gap repair](navigation-demo-gap-review.md) clears all 868 demo-control candidates across 672 pointer and 672 text-spacing conditions, preserving 5,152 closed-state and 5,040 expanded-state native heights under super-compact page profiles. The [disclosure batch](disclosure-spacing-pointer-evaluation.md) passes all 1,008 pointer conditions and 968 unique text-spacing conditions. Firefox/320px accordion-gallery focus clipping leaves one failure and 39 unreached conditions; temporary body scroll padding passes 42 diagnostic conditions, pending demo-versus-canonical ownership. Dedicated fixtures reach 52 pages (70 remain); review 448 disclosure demo-control and 2,016 link candidates next. The approved gallery-owned body clearance subsequently passes all 168 pointer and 168 text-spacing reruns, preserves 1,736 closed and 1,736 expanded super-compact target dimensions, and completes both six-page 1,008-condition matrices with 25,368 restorations. The [disclosure demo-gap review](disclosure-demo-gap-review.md) clears all 448 property-control candidates across both 504-condition matrices, preserving 2,856 closed and 3,752 expanded super-compact control heights. The 2,016 link observations comprise 336 sentence-embedded references, 504 related-component-list links and 1,176 utility-navigation links; the [link-gap repair](disclosure-link-gap-review.md) now clears the latter two categories across both fresh 1,008-condition matrices, with 25,368 text-spacing restorations and 1,176 expanded states per matrix. All 6,048 closed and 7,000 expanded super-compact native-control dimensions are preserved. Keep the 336 sentence-embedded observations separate; the [table-family batch](table-spacing-pointer-evaluation.md) now passes 1,008 text-spacing conditions with 24,864 restorations and 1,344 changed states. Pointer/inspection has 924 passes, two Firefox emulated-touch native-select failures and 82 unreached cases; a standalone native reproduction is retained, with separate keyboard evidence per the user decision. Independent geometry completes 1,008 closed inventories. The [table demo-gap review](table-demo-gap-review.md) clears all 896 demo-control candidates across 504 text-spacing passes and 462 pointer passes, retaining two Firefox failures and 40 unreached conditions; independent geometry completes the 504 closed inventories. All 2,632 closed and 3,360 changed-state super-compact native-control heights are unchanged. The [ownership review](table-target-ownership-review.md) attributes 1,120 sort-header candidates to authored row composition and classifies 2,856 links as Related lists/utility navigation. The [demo layout repair](table-demo-layout-repair.md) clears all 3,976 row/link candidates across 1,008 text-spacing passes and 924 pointer/inspection passes, retaining two raw Firefox failures and 82 unreached cases. Geometry completes 1,008 closed inventories; all 4,816 closed and 5,978 changed-state super-compact native-control heights are unchanged. Preserve canonical paginator spacing as an unresolved finding and keep raw Firefox failure separate from keyboard evidence. The [chip/app-bar/sheet batch](composition-spacing-pointer-evaluation.md) now passes both 1,008-condition matrices after demo-owned inventory-table wrapping, with 17,136 restorations and 268 unchanged pilot super-compact native-control dimensions. The [composition demo-gap review](composition-demo-gap-review.md) clears 1,820 field/form-action/utility-link observations across both 1,008-condition matrices, retaining 336 sentence-embedded chip references separately. All 3,752 closed and 4,816 changed-state super-compact native heights are unchanged; only the sheet form-action widths follow their new wrapping row. The [card/badge/alert batch](content-spacing-pointer-evaluation.md) now passes both 1,008-condition matrices with 12,096 restorations and 1,680 state observations each. All 176 pilot super-compact native-control dimensions are unchanged. The subsequent [content demo-gap review](content-demo-gap-review.md) clears all 2,044 closed and 3,836 changed-state candidates using existing demo field/option/link layout classes. Both 1,008-condition matrices pass with 12,096 exact restorations; all 2,464 closed and 5,320 changed-state super-compact native widths/heights are unchanged. No component, token, shared CSS or tooltip changes. The subsequent [progress-family evaluation](progress-spacing-pointer-evaluation.md) passes both 672-condition matrices with 6,888 restorations and 1,344 state observations each; all 84 pilot super-compact native dimensions are unchanged. The subsequent [progress demo-gap review](progress-demo-gap-review.md) clears all 1,596 closed and 3,780 changed-state candidates using existing shared demo layout classes. Both 672-condition matrices pass with 6,888 restorations; all 1,176 closed and 3,528 changed-state super-compact native widths/heights are unchanged. No component, theme token, shared CSS or tooltip changes. The subsequent [feedback-family evaluation](feedback-spacing-pointer-evaluation.md) passes both 1,008-condition matrices with 13,440 restorations and 1,176 state observations each; all 248 pilot super-compact native dimensions are unchanged. The subsequent [feedback demo-gap review](feedback-demo-gap-review.md) clears 2,688 targeted closed and 3,892 changed-state observations using existing demo layout classes; 336 inline toast references remain separately classified. Both 1,008-condition matrices pass with 13,440 restorations; all 3,472 closed and 5,264 changed-state super-compact native dimensions are unchanged. Three Chromium load-interrupted batches pass on unchanged reruns. No component, token, shared CSS or tooltip changes. The subsequent [layout-family evaluation](layout-spacing-pointer-evaluation.md) passes both 1,008-condition matrices with 11,088 restorations and 1,848 state observations each; all 144 pilot super-compact native dimensions are unchanged. The subsequent [layout demo-gap review](layout-demo-gap-review.md) clears all 1,568 closed and 2,940 changed-state candidates with existing demo classes. Both 1,008-condition matrices pass with 11,088 restorations; all 2,016 closed and 5,600 changed-state super-compact native dimensions are unchanged. Shared test diagnostics capture ERR_NETWORK_CHANGED on localhost runtime/style requests with an absent runtime; interrupted attempts and passing isolated runs remain separate, and the network-event source remains open. No component, token, shared CSS or tooltip changes. The subsequent [text/icon/avatar batch](identity-spacing-pointer-evaluation.md) registers six more pages: pointer geometry/interaction collection reaches 92 pages (30 remain), with all 1,008 new pointer conditions passing. The [focus diagnosis and approved demo opt-in](icon-gallery-focus-diagnosis.md#approved-demo-opt-in-and-final-verification) resolve the wide fixture assumption and narrow Firefox focus reveal: all 1,008 spacing conditions pass with 12,936 exact restorations. All 168 affected pointer conditions pass; 504 targets and 3,472 icon roots retain their super-compact dimensions. The approved demo-owned specimen scroll region fixes missing-font clipping without changing canonical glyphs. Retain the raw Chromium tap/edit pilot failure despite later pointer passes. The [text/icon/avatar demo-gap review](identity-demo-gap-review.md) clears all 1,876 closed and 5,320 changed-state candidates with existing demo classes. Both 1,008-condition matrices pass with 12,936 exact restorations; 2,296 closed and 8,680 changed-state super-compact native dimensions and 4,928 content-root dimensions match. Preserve the reproduced Chromium editing pilot failure separately from passing keyboard/full-matrix evidence. The [surface/media-preview/data-view batch](preview-spacing-pointer-evaluation.md) now registers 98/122 pages (24 remain). All 1,008 spacing conditions pass with 16,128 exact restorations. Pointer collection records 966 passes and 42 Chromium coarse surface-gallery restoration failures across 1,008 outcomes; raw traces and passing keyboard evidence remain separate. Retain the additional media-preview pilot failure despite full-run passes. No production sizing or tooltip changes. The [surface editing diagnosis](surface-editing-diagnosis.md) records 168 comparisons: all 30 Chromium failures reproduce rapid-tap selection loss without requiring runtime/CSS; Firefox passes all 84. A minimal two-input page reproduces it, and waiting only after the second tap still fails in four separate cases. Retain the raw acceptance failure and physical-device boundary; no shared caret policy or timing workaround is adopted. The [preview demo-gap review](preview-demo-gap-review.md) clears 952 non-link and 1,260 utility-link closed observations with existing demo classes; 252 sentence-link observations remain separately classified. All 1,008 spacing conditions pass with 16,128 exact restorations. Pointer results remain 966 passes and the same 42 retained failures. All 3,752 closed and 16,016 changed-state super-compact control dimensions plus 3,752 preview-root dimensions match. The [tab/step/tree-item verification](payload-spacing-pointer-evaluation.md) registers 104/122 pages (18 remain). Both 1,008-condition matrices pass with 18,816 exact restorations; 336 focused gallery conditions add selected-step/collapsed-tree measurements. The initial Playwright aria-disabled actionability timeout is retained separately from the corrected, hit-tested native-coordinate negative check. No production sizing or tooltip changes. The [payload demo-gap review](payload-demo-gap-review.md) clears all 616 property-field and 1,512 utility-link closed candidates and all 15,232 changed-state candidates using existing demo classes. Both 1,008-condition matrices pass with 18,816 exact restorations; all 4,032 closed and 30,856 changed-state super-compact non-link dimensions match. Sentence references retain prose layout without recorded conflicts. The [choice/theme verification](choice-theme-spacing-pointer-evaluation.md) registers 110/122 pages (12 remain). Pilots pass 72 pointer and 18 spacing conditions, but full acceptance is incomplete: Firefox leaves a gallery trigger partially offscreen and separately fails to update checked menu state after changing the host theme. Focus-reveal ownership is pending; 685 passing spacing conditions and interrupted pointer evidence are retained without a full-matrix claim. The [theme-switch follow-up](theme-switch-followup.md) applies approved demo-owned focus reveal (24 representative spacing passes, 1,056 exact restorations, 468 unchanged control dimensions including 156 super-compact controls). Its diagnostic confirms premature concurrent settlement in the pointer fixture; ordered public owner-to-child lifecycle waits reach all 84 selections ready before assertion in the Firefox comparison. The subsequent [complete choice/theme matrices](choice-theme-complete-matrices.md) pass all 1,008 pointer and 1,008 text-spacing conditions with 16,632 exact restorations and 336 super-compact conditions per matrix. All eight batches exit 0 and cardinality checks confirm full unique coverage. The [demo-gap review](choice-theme-demo-gap-review.md) classifies these as 280 field, 1,260 utility-link and 504 sentence-link observations. Demo layout repairs pass focused 144-condition pointer and text-spacing matrices with 2,376 exact restorations; all 592 closed and 12,400 changed-state super-compact control dimensions match. The matched subset clears all 40 field and 180 utility-link candidates; 72 sentence-link observations remain separate. Twelve top-layer popup observations pass 72 menu-item center hit checks, while raw cross-layer geometry remains retained. The [complete repair rerun](choice-theme-gap-complete-matrices.md) now passes both 1,008-condition matrices with 16,632 exact restorations. All 280 field and 1,260 utility-link closed candidates clear; 504 sentence-link observations remain separate. All 4,144 closed and 86,800 changed-state super-compact dimensions match. Raw popup/background candidates remain unfiltered, all eight batches exit 0, and cardinality checks confirm unique full coverage. The [command-property batch](command-properties-spacing-pointer-evaluation.md) completes both 504-condition matrices: all text-spacing conditions pass with 37,800 exact restorations, while pointer checks retain 483 passes and 21 Chromium/320px coarse-input icon-button label-restoration failures. Named demo-owned scroll regions repair missing-font specimen clipping; all 906 compared target dimensions match, including 302 super-compact. Registration reaches 113/122 pages (nine remain). The [ownership review](command-property-spacing-ownership-review.md) classifies all 728 closed and 13,006 changed-state candidates: three demo icon row/grid groups and two utility-link rows, with no unknown or cross-owner pairs. The [approved 24px demo-gap repair](command-property-gap-repair.md) subsequently passes all 504 geometry conditions with zero candidates and 35,784 preserved dimensions, including 11,928 super-compact. Focused spacing passes 72/72 conditions with 5,400 exact restorations; pointer checks retain 69 passes and three Chromium restoration failures. All 1,170 returned pointer changed states have clear spacing. Four raw preview-height mismatches remain; 12 separately calibrated settled comparisons match and immediate samples expose prior projections. Preserve the raw mismatches, failed diagnostic calibrations, earlier native failures and keyboard evidence. Next add a separate settled-geometry pass and complete all-theme interactions without changing raw input timing, then add menu property/gallery and LTR/RTL navigation pages. Both matrices have 504 unique configurations and 168 super-compact conditions; keyboard evidence does not replace raw pointer failures. Preserve earlier raw failures and separate keyboard evidence. Preserve the distinction between initial diagnostic evidence and the checked-in repairs; the 3,584 tabs/tree row and 2,520 link candidates, earlier canonical time rows and native-thumb adjacency remain separate acceptance work. |
| MW-11 | [Matrix published](mw-browser-acceptance.md#feature-support-and-refusal-matrix) | WebKit on Windows, Chromium and Firefox have bounded browser evidence. [Hardware, palettes and speech](mw-browser-acceptance.md#remaining-acceptance-gates) remain open. Keep the native scope, popup and until-found boundaries. |

The table lists confirmed source/contract gaps separately from optional native
modernizations and missing acceptance evidence. It does not treat all deviations
from a preferred guide implementation as WCAG failures.

### Applying guidance within the existing contracts

- Keep shared composite keyboard controllers as the current owner. Adopting
  `focusgroup` would require feature detection and retiring duplicate roving
  listeners; adding the attribute alone is not a fix.
- Keep ordinary `hidden` on mutually exclusive panels until a shared
  `beforematch`/selection contract is designed. Host `hidden="until-found"`
  already follows the explicit native convention; do not silently introduce a
  reveal handler or polyfill that contradicts it.
- Keep `cem-toast`'s persistent inline-status scope. A queued, timed top-layer
  notification service with history, dismissal and focus return is separate
  functionality, not an attribute-only audit correction.
- Retain Google icon-font support requested by the owner. A CSS mask/token icon
  engine is an optional alternative, not a reason to remove working font paths.
- Preserve Studio's owner-requested radio-choice threshold of seven; the
  forms guide's smaller rule of thumb does not supersede that choice.
- Measure consumer performance before adding containment, lazy rendering or
  preload hints indiscriminately. Retained payload identity, visible media and
  accessible content must survive optimizations. Optional consumer builds may
  reduce dependencies; canonical theme/component release artifacts keep all
  public tokens and declarations.
- Preview sandbox/CSP/resource admission stays in the shared capability and
  application boundary. This audit does not grant ambient network or script
  access or claim deployment headers are owned by component markup.
- Dialogs keep native modal/nonmodal owners and the shared compatibility paths
  already required by the dialog contract. Prior modal-backdrop work recorded
  Chromium/Firefox pixel and native-reference wheel comparisons. That evidence
  is historical; this audit reruns their colocated stories, not those pixel
  probes. Native scroll containment remains progressive enhancement without
  root scroll locks; WebKit acceptance is still open.

## Component matrix

Every row also uses the `html`, `css`, `accessibility`, `color` and
`web-components` discipline review. “No additional finding” means none found in
this bounded source review; MW-10/MW-11 remain shared acceptance limits.
Story counts below total **411** across **59** passing files.
These counts describe the initial audit snapshot; follow-up closures below
record their additional stories and verification separately.

<!-- Rows name the exact source and story owners rather than generated copies. -->

| Component / declaration | Story evidence | Owner and guide-specific review | Result / remaining work |
| --- | --- | --- | --- |
| [cem-accordion](../src/components/cem-accordion/cem-accordion.xhtml) | [4 stories](../src/components/cem-accordion/cem-accordion.stories.ts) | Named group of expansion owners. Guides: accordion; css-layout. | Native-button keyboard ownership; no group arrow interception. MW-09. |
| [cem-action](../src/components/cem-action/cem-action.xhtml) | [21 stories](../src/components/cem-action/cem-action.stories.ts) | Native button; submit/command/popover attributes. Guides: forms; menu. | Type defaults to button; selection/menu-radio states remain distinct. No additional finding. |
| [cem-alert](../src/components/cem-alert/cem-alert.xhtml) | [4 stories](../src/components/cem-alert/cem-alert.stories.ts) | Status by default; explicit urgent alert. Guides: persistent-toast-notifications. | Tone does not implicitly escalate urgency; projected text stays literal. No additional finding. |
| [cem-app-bar](../src/components/cem-app-bar/cem-app-bar.xhtml) | [7 stories](../src/components/cem-app-bar/cem-app-bar.stories.ts) | Named header/banner; native projected controls. Guides: css-layout. | Global banner intent requires appropriate application placement/uniqueness. MW-11. |
| [cem-autocomplete](../src/components/cem-autocomplete/cem-autocomplete.xhtml) | [9 stories](../src/components/cem-autocomplete/cem-autocomplete.stories.ts) | Native text input/combobox; FACE host; grouped listbox. Guides: forms. | Expanded/controls/active-descendant state is shared editable-choice owned. MW-07/MW-11 acceptance applies. |
| [cem-avatar](../src/components/cem-avatar/cem-avatar.xhtml) | [5 stories](../src/components/cem-avatar/cem-avatar.stories.ts) | Named image role with initials/projected media. Guides: icons; performance. | Author supplies identity and media alternatives; no activation or live region. No additional finding. |
| [cem-badge](../src/components/cem-badge/cem-badge.xhtml) | [4 stories](../src/components/cem-badge/cem-badge.stories.ts) | Passive text span. Guides: css-layout. | No focus or live region; visible wording supplements tone. No additional finding. |
| [cem-card](../src/components/cem-card/cem-card.xhtml) | [8 stories](../src/components/cem-card/cem-card.stories.ts) | Optional named section; projected task controls. Guides: css-layout. | Busy state does not turn the whole surface into a live announcement. No additional finding. |
| [cem-checkbox](../src/components/cem-checkbox/cem-checkbox.xhtml) | [5 stories](../src/components/cem-checkbox/cem-checkbox.stories.ts) | Wrapping label and native checkbox. Guides: checkbox; forms. | Shared indeterminate property; native form/reset, no duplicate FACE value. MW-07 label-association review. |
| [cem-chip](../src/components/cem-chip/cem-chip.xhtml) | [1 stories](../src/components/cem-chip/cem-chip.stories.ts) | Passive span or native pressed button. Guides: forms. | MW-01 fixed; passive text/role/tab-stop regression and unchanged checkable behavior. |
| [cem-data-view](../src/components/cem-data-view/cem-data-view.xhtml) | [4 stories](../src/components/cem-data-view/cem-data-view.stories.ts) | Named scroll region; native table/caption/th. Guides: responsive-table; security. | Bounded typed data parsing; header scope preserved. MW-05 documents contrast with cem-table. |
| [cem-datepicker](../src/components/cem-datepicker/cem-datepicker.xhtml) | [10 stories](../src/components/cem-datepicker/cem-datepicker.stories.ts) | Retained authored input; native dialog/calendar grid. Guides: forms; css-layout. | Shared calendar/surface focus and ARIA owners; native modal scrim contract. MW-11. |
| [cem-dialog](../src/components/cem-dialog/cem-dialog.xhtml) | [9 stories](../src/components/cem-dialog/cem-dialog.stories.ts) | Native dialog; modal, local or popover state. Guides: css-layout; security. | Shared surface owns modality/dismissal/focus; modal and popover states are exclusive. MW-11. |
| [cem-dialog-shell](../src/components/cem-dialog-shell/cem-dialog-shell.xhtml) | [5 stories](../src/components/cem-dialog-shell/cem-dialog-shell.stories.ts) | Native dialog; projected trigger/body owners. Guides: css-layout. | Same shared surface lifecycle and modal-only scrim ownership. MW-11. |
| [cem-divider](../src/components/cem-divider/cem-divider.xhtml) | [6 stories](../src/components/cem-divider/cem-divider.stories.ts) | Separator role or hidden decoration. Guides: css-layout. | Orientation explicit; decorative path omits separator semantics. No additional finding. |
| [cem-dropdown](../src/components/cem-dropdown/cem-dropdown.xhtml) | [2 stories](../src/components/cem-dropdown/cem-dropdown.stories.ts) | Native trigger plus shared popup owner. Guides: menu; css-layout. | Geometry and dismissal shared; arbitrary popup content is not automatically a menu. MW-11. |
| [cem-expansion](../src/components/cem-expansion/cem-expansion.xhtml) | [8 stories](../src/components/cem-expansion/cem-expansion.stories.ts) | Native button inside native h1–h6; retained panel. Guides: accordion; search-hidden-content. | No extra arrows; optional panel region avoids landmark proliferation. MW-09. |
| [cem-field](../src/components/cem-field/cem-field.xhtml) | [7 stories](../src/components/cem-field/cem-field.stories.ts) | Native input with explicit label; FACE host. Guides: forms. | Internal form="" avoids duplicate submission; shared validity/reset. MW-07. |
| [cem-fieldset](../src/components/cem-fieldset/cem-fieldset.xhtml) | [6 stories](../src/components/cem-fieldset/cem-fieldset.stories.ts) | Native fieldset/legend and retained controls. Guides: forms. | Native disabled inheritance and legend naming. MW-07 explicit label association applies to children. |
| [cem-grid](../src/components/cem-grid/cem-grid.xhtml) | [4 stories](../src/components/cem-grid/cem-grid.stories.ts) | Structural grid wrapper. Guides: css-layout. | No invented landmark/focus semantics; token spacing and intrinsic tracks. MW-10 reflow measurement. |
| [cem-icon](../src/components/cem-icon/cem-icon.xhtml) | [7 stories](../src/components/cem-icon/cem-icon.stories.ts) | Decorative hidden glyph or named image role. Guides: icons; performance. | Unicode, image, font and Google ligature paths; caller owns font loading. No mandatory icon-engine rewrite. |
| [cem-icon-button](../src/components/cem-icon-button/cem-icon-button.xhtml) | [19 stories](../src/components/cem-icon-button/cem-icon-button.stories.ts) | Native button or anchor; embedded icon. Guides: icons; forms; menu. | Disabled link removes href/tab stop; button type is explicit. MW-04. |
| [cem-list](../src/components/cem-list/cem-list.xhtml) | [6 stories](../src/components/cem-list/cem-list.stories.ts) | Native selectable select or passive ul. Guides: forms. | Native options/change ownership; passive list keeps list semantics without a reset. No additional finding. |
| [cem-media-preview](../src/components/cem-media-preview/cem-media-preview.xhtml) | [12 stories](../src/components/cem-media-preview/cem-media-preview.stories.ts) | Named figure; text region or sandboxed titled iframe. Guides: html; security; performance. | MW-02 fixed; exact text remains inert; fixed document CSP and explicit live resource admission preserved. |
| [cem-menu](../src/components/cem-menu/cem-menu.xhtml) | [4 stories](../src/components/cem-menu/cem-menu.stories.ts) | Group in native mode; menu/menubar in composite mode. Guides: menu; app-menus. | Shared roving/typeahead and submenu geometry; no second focusgroup system added. MW-03 resolved in the follow-up below; MW-11 remains open. |
| [cem-menu-item](../src/components/cem-menu-item/cem-menu-item.xhtml) | [7 stories](../src/components/cem-menu-item/cem-menu-item.stories.ts) | Native button or anchor; controller-owned composite role. Guides: menu; app-menus. | Submenu trigger and leaf navigation have distinct paths. MW-03 native-mode role mismatch resolved in the follow-up below. |
| [cem-nav](../src/components/cem-nav/cem-nav.xhtml) | [10 stories](../src/components/cem-nav/cem-nav.stories.ts) | Named nav; optional native disclosure button. Guides: menu; accordion. | Navigation remains ordinary links rather than menu roles; expanded/hidden mirrored. No additional finding. |
| [cem-option](../src/components/cem-option/cem-option.xhtml) | [5 stories](../src/components/cem-option/cem-option.stories.ts) | Passive choice payload wrapper. Guides: forms. | Consuming select/autocomplete/time controller owns option semantics, state and focus. No additional finding. |
| [cem-option-group](../src/components/cem-option-group/cem-option-group.xhtml) | [7 stories](../src/components/cem-option-group/cem-option-group.stories.ts) | Passive group payload wrapper. Guides: forms. | Consuming controller supplies group name/role and inherited disabled state. No additional finding. |
| [cem-paginator](../src/components/cem-paginator/cem-paginator.xhtml) | [7 stories](../src/components/cem-paginator/cem-paginator.stories.ts) | Named nav; select and native action buttons; status. Guides: forms. | Native keyboard, range status and boundary-disabled state remain separate. MW-10 target measurement. |
| [cem-progress](../src/components/cem-progress/cem-progress.xhtml) | [4 stories](../src/components/cem-progress/cem-progress.stories.ts) | Named native progress. Guides: progress. | Indeterminate omits value; explicit zero retained. No additional finding. |
| [cem-progress-spinner](../src/components/cem-progress-spinner/cem-progress-spinner.xhtml) | [7 stories](../src/components/cem-progress-spinner/cem-progress-spinner.stories.ts) | Named native progressbar; retained decorative SVG. Guides: progress-ring; motion. | Normalized determinate state, forced colors and static reduced-motion arc. MW-09 accepted native semantics. |
| [cem-radio](../src/components/cem-radio/cem-radio.xhtml) | [4 stories](../src/components/cem-radio/cem-radio.stories.ts) | Wrapping label and native radio. Guides: forms; checkbox. | Browser group/form/reset semantics and disabled-peer skipping. MW-07 label association. |
| [cem-recovery-status](../src/components/cem-recovery-status/cem-recovery-status.xhtml) | [4 stories](../src/components/cem-recovery-status/cem-recovery-status.stories.ts) | Native details/summary; explanatory status text. Guides: accordion; security. | Disclosure reports observations, never authorizes recovery or reads credentials. No additional finding. |
| [cem-select](../src/components/cem-select/cem-select.xhtml) | [20 stories](../src/components/cem-select/cem-select.stories.ts) | FACE host; button combobox/listbox or native radio group. Guides: forms. | Choice capability owns value, active IDs and groups; no duplicate form values. MW-07/MW-11 acceptance. |
| [cem-sheet](../src/components/cem-sheet/cem-sheet.xhtml) | [4 stories](../src/components/cem-sheet/cem-sheet.stories.ts) | Named region/aside with heading. Guides: css-layout. | Inline feedback surface, not an implicit modal/focus trap; application owns opener. No additional finding. |
| [cem-skeleton](../src/components/cem-skeleton/cem-skeleton.xhtml) | [5 stories](../src/components/cem-skeleton/cem-skeleton.stories.ts) | Hidden, inert placeholder span. Guides: motion. | No accessible fake content or focus target; no authored animation. No additional finding. |
| [cem-slider](../src/components/cem-slider/cem-slider.xhtml) | [7 stories](../src/components/cem-slider/cem-slider.stories.ts) | Retained native range input(s); hidden visual track. Guides: slider; forms. | Shared range preparation; browser keyboard/form ownership, separate engine thumb styles. MW-10/MW-11. |
| [cem-sort-header](../src/components/cem-sort-header/cem-sort-header.xhtml) | [6 stories](../src/components/cem-sort-header/cem-sort-header.stories.ts) | ARIA columnheader containing native button. Guides: sortable-table. | Single sorted peer after activation; application owns row order/status. MW-05 native composition/name review. |
| [cem-source-editor](../src/components/cem-source-editor/cem-source-editor.xhtml) | [10 stories](../src/components/cem-source-editor/cem-source-editor.stories.ts) | Focusable plaintext-only editing pre with textbox role. Guides: forms; security. | Shared plaintext-editor owns edits/highlighting; read-only/disabled explicit. MW-11 physical AT/editing verification. |
| [cem-stack](../src/components/cem-stack/cem-stack.xhtml) | [4 stories](../src/components/cem-stack/cem-stack.stories.ts) | Structural flex wrapper. Guides: css-layout. | Layout alone adds no role, focus or live region. MW-10 narrow-content measurement. |
| [cem-step](../src/components/cem-step/cem-step.xhtml) | [5 stories](../src/components/cem-step/cem-step.stories.ts) | Passive retained step payload. Guides: tabs; forms. | Stepper owns workflow actions/regions; no independent step action. No additional finding. |
| [cem-stepper](../src/components/cem-stepper/cem-stepper.xhtml) | [7 stories](../src/components/cem-stepper/cem-stepper.stories.ts) | Named section, ordered steps, native buttons and regions. Guides: tabs; forms. | Current step differs from tab selection; manual workflow availability is explicit. MW-10/MW-11. |
| [cem-suggestions](../src/components/cem-suggestions/cem-suggestions.xhtml) | [13 stories](../src/components/cem-suggestions/cem-suggestions.stories.ts) | Retained editor; datalist or popover listbox; polite status. Guides: forms; security. | Shared suggestions owner supplies relationships and keyboard; native datalist limits remain explicit. MW-11. |
| [cem-surface](../src/components/cem-surface/cem-surface.xhtml) | [5 stories](../src/components/cem-surface/cem-surface.stories.ts) | Optional named section with busy/empty state. Guides: css-layout. | No whole-surface live region or synthetic focus. No additional finding. |
| [cem-switch](../src/components/cem-switch/cem-switch.xhtml) | [3 stories](../src/components/cem-switch/cem-switch.stories.ts) | Wrapping label and native checkbox with switch role. Guides: switch; forms. | Native checked/form/keyboard state retained. MW-09 native appearance evaluation; MW-07 labels. |
| [cem-tab](../src/components/cem-tab/cem-tab.xhtml) | [5 stories](../src/components/cem-tab/cem-tab.stories.ts) | Passive retained panel payload. Guides: tabs. | Tabs owns button/panel relationship and visibility. No additional finding beyond MW-06 consumer. |
| [cem-table](../src/components/cem-table/cem-table.xhtml) | [3 stories](../src/components/cem-table/cem-table.stories.ts) | Named ARIA table; projected rows/cells. Guides: responsive-table; sortable-table. | Passive table has no sorting controller; caller owns row semantics. MW-05. |
| [cem-tabs](../src/components/cem-tabs/cem-tabs.xhtml) | [7 stories](../src/components/cem-tabs/cem-tabs.stories.ts) | Tablist; native tab buttons and reciprocal panels. Guides: tabs; search-hidden-content. | Manual activation, stable IDs and retained payload controls are intentional. MW-06. |
| [cem-text](../src/components/cem-text/cem-text.xhtml) | [5 stories](../src/components/cem-text/cem-text.stories.ts) | Passive text span; visual variants. Guides: css-layout. | Heading variant changes typography only; authors must supply a real surrounding heading when needed. |
| [cem-text-field](../src/components/cem-text-field/cem-text-field.xhtml) | [7 stories](../src/components/cem-text-field/cem-text-field.stories.ts) | Native input with explicit label; FACE host. Guides: forms. | Value slice and shared form owner; host name is not a native input name. MW-07. |
| [cem-textarea](../src/components/cem-textarea/cem-textarea.xhtml) | [13 stories](../src/components/cem-textarea/cem-textarea.stories.ts) | Native textarea with explicit label; FACE host. Guides: forms. | Native rows/length/readonly and shared value/reset ownership. MW-07 editing attributes/labels. |
| [cem-theme-switch](../src/components/cem-theme-switch/cem-theme-switch.xhtml) | [9 stories](../src/components/cem-theme-switch/cem-theme-switch.stories.ts) | Named native icon trigger and radio menu items. Guides: menu; color; design-token-reactivity. | Six theme choices, including Presentation; storage/selection stays declarative. MW-11 composition verification. |
| [cem-timepicker](../src/components/cem-timepicker/cem-timepicker.xhtml) | [7 stories](../src/components/cem-timepicker/cem-timepicker.stories.ts) | Retained native input; popover listbox. Guides: forms. | Shared time-input sets popup name from the input and owns active options. MW-11. |
| [cem-toast](../src/components/cem-toast/cem-toast.xhtml) | [4 stories](../src/components/cem-toast/cem-toast.stories.ts) | Persistent inline polite status. Guides: persistent-toast-notifications. | Current contract is inline, without queue/timer/overlay; do not claim full overlay-toast implementation. |
| [cem-tooltip](../src/components/cem-tooltip/cem-tooltip.xhtml) | [10 stories](../src/components/cem-tooltip/cem-tooltip.stories.ts) | Noninteractive manual popover with tooltip role. Guides: interest-triggered-tooltips. | Persistent description, hoverability and Escape owned by native-surface. MW-08. |
| [cem-tree](../src/components/cem-tree/cem-tree.xhtml) | [13 stories](../src/components/cem-tree/cem-tree.stories.ts) | Named tree; native buttons exposed as treeitems. Guides: accessibility. | Stable hierarchy/position/selection/expanded state; shared tree-view keyboard. MW-10/MW-11. |
| [cem-tree-item](../src/components/cem-tree-item/cem-tree-item.xhtml) | [5 stories](../src/components/cem-tree-item/cem-tree-item.stories.ts) | Passive recursive tree payload. Guides: accessibility. | Tree owns levels, groups, focus and expansion. Standalone wrapper invents none. No additional finding. |
| [cem-workspace](../src/components/cem-workspace/cem-workspace.xhtml) | [10 stories](../src/components/cem-workspace/cem-workspace.stories.ts) | Named section with four headed regions. Guides: css-layout; performance. | Native/projected editor/actions remain owners; application chooses useful region labels. MW-10/MW-11. |

## Verification performed for this audit

Known Nx targets ran with `NX_DAEMON=false`; prerequisites were already built.
`--excludeTaskDependencies` avoided rebuilding/cleaning the shared runtime while
browser suites were running. No operation timeout, worker budget, checkpoint
limit, theme definition or dependency policy changed.

| Check | Result and scope |
| --- | --- |
| `yarn nx run cem-elements:test --excludeTaskDependencies --args='packages/cem-components/src/components --no-file-parallelism'` | Baseline before the two fixes: 59 files, 411 tests passed. |
| Same target restricted to `cem-chip/cem-chip.stories.ts` and `cem-media-preview/cem-media-preview.stories.ts` | After the fixes: 2 files, 13 tests passed, including worker/fallback exact text, named-role lookup and retained focus/node checks. |
| `yarn nx run-many -t verify-declarative verify-style-contract verify-state-matrix -p @epa-wg/cem-components --excludeTaskDependencies` | Passed; 59 canonical primitives, 497 generated theme tokens, 9 style-gate regression tests. The state-matrix gate is a coverage/accounting check, not a substitute for browser assertions. |
| `yarn nx run-many -t build:catalog build:playgrounds build:bundle -p @epa-wg/cem-components --excludeTaskDependencies` | Passed; catalog includes all 59 declarations and 8 source-linked examples; bundle refreshed from canonical declarations. |
| `yarn nx run @epa-wg/cem-components:verify-passive --excludeTaskDependencies --args='--passive-component=cem-media-preview'` | Passed: workspace and isolated packed property pages, five-theme galleries, bundle, literal text, named text region, visible focus and forced colors. |
| `yarn nx run @epa-wg/cem-components:verify-navigation --excludeTaskDependencies` | Passed on isolated rerun: workspace and isolated packed nav/tabs/stepper/tree/list/chip galleries, properties, project-navigation workflow and bundle. Added passive-chip text/role/name/tab-stop checks use existing public samples. |
| `yarn nx run @epa-wg/cem-components:verify-package --excludeTaskDependencies` | Passed: 329 packed files, all 59 canonical declaration/property/gallery exports, public catalog, one dist stylesheet and no retired runtime copies. |
| `yarn nx run @epa-wg/cem-components:lint --excludeTaskDependencies` | Passed with 0 errors and 180 existing non-null assertion warnings. |

The first navigation gate timed out at the unchanged `cem-list` gallery's
render-readiness predicate after 30 seconds; its subsequent diagnostic returned
an empty missing-sample list. The isolated rerun passed without a code or timeout
change. Nx reported the task as flaky. This is recorded as an unresolved
intermittent readiness observation, not attributed to these attribute changes.

No full all-family gallery rerun, WebKit run, public deployment, physical-device
or spoken assistive-technology acceptance is claimed. Theme inheritance and
forced-color checks exercise the existing contracts; they do not prove every
possible consumer combination. MW-05 implementation and verification are tracked
in the checklist alongside MW-06 through MW-11. MW-03 and MW-04 are resolved below.

## MW-03 native and composite menu role closure

Completed as a follow-up to the initial audit on 2026-11-15. The original
411-test baseline and per-row counts above are historical; this change adds two
source-backed menu lifecycle stories.

- Standalone/native-mode items expose native buttons and links. The item
  declaration contains no hard-coded `menuitem` role. This intentionally changes
  queries that depended on the former standalone role.
- Shared `composite-menu` assigns roles only in menu mode, including nested
  owners. Native mode restores original roles/tab stops and releases generated
  menu popup relationships. Existing explicit checkable menu roles survive.
- Controls retain identity through child rerenders, live mode changes and
  transfer. Controller ownership is released on removal/disconnect before a new
  collection claims the same node. Closing a submenu during a mode change
  returns its inside focus; a change from an outside control keeps outside focus.
  Open triggers close before their attributes are released, so dismissal cannot
  reintroduce a stale `aria-expanded` after transfer.
- Parent-produced slice-driven mode changes are covered as well as direct host
  attributes. A shipped-page accessibility snapshot exposed a separate naming
  issue: the generated arrow yielded “Commands ▾”. Empty CSS content alternatives
  now keep that decoration visible without adding it to the command name, as
  described by [CSS generated-content alternatives](https://www.w3.org/TR/css-content-3/#alt).
- All behavior remains in `cem-elements`; the component stays declarative.
  The existing shared keyboard controller remains the sole roving-focus owner;
  adding native focusgroup alongside it would create duplicate keyboard handling.
  Visual treatment, canonical tokens, inherited overrides, operation budgets and browser
  support policy are unchanged.

The new worker and main-thread fallback stories first reproduced the wrong
native role. After removing that role, they exposed inappropriate native-mode
popup relationships. The completed correction passes 29 focused tests across
menu, menu-item, dropdown, theme-switch, shared task relay and typed relationship
lifecycle files. The six menu stories also pass after switching the cross-component
fixture import to the required shared source loader. Runtime build, architecture,
style, state-matrix, catalog, playground and bundle checks pass. The state-matrix
inventory now points to the native-button assertion instead of the obsolete
standalone-menuitem assertion.

Final delivery verification:

- `yarn nx run @epa-wg/cem-components:verify-playgrounds --excludeTaskDependencies --args='--menus-only'`
  passes source and isolated packed menu/menu-item galleries, item properties,
  slice-driven native/composite mode cycles, exact browser role/name queries,
  native Tab order, nested Escape/focus return, outside focus, retained owners
  and the release bundle. The gallery inventory check now requires the five
  base themes and compares exact authored theme sections, including the existing
  Presentation section in the menu-item gallery; duplicates/unknown themes fail.
- All 29 focused stories pass with the final code, including six themes,
  inherited styling and forced colors in the menu-item contour checks. Trusted
  pointer tests use explicit browser role/name locators: the installed Vitest
  element-to-selector helper incorrectly parsed CSS content alternatives as
  part of an element's name. Native browser names remain exact; no production
  workaround, dependency patch or timeout increase was introduced for that tool.
- Runtime TypeScript build and component declarative/style/state/catalog,
  playground/bundle and package gates pass. Component lint has zero errors and
  the existing 180 non-null assertion warnings. The public catalog remains 59
  declarations and the packed component package remains 329 files.

Physical assistive technology and WebKit acceptance remain MW-11 work. This
closure does not claim a full all-family gallery or all-component story rerun.


## MW-04 icon control naming closure

Completed as a follow-up to the initial audit on 2026-11-15. The matrix above
retains its initial story counts; two new source-backed naming stories exercise
the worker and main-thread fallback paths.

- Native buttons and links forward `aria-labelledby`. Explicit `aria-label` and
  the existing `label` alias remain supported; otherwise projected text supplies
  the native name. Icon-only buttons no longer receive the invented “Icon action”
  name; glyphs remain decorative. This is an intentional compatibility change for bare controls and old
  role/name queries, recorded in the public contract and examples.
- Valid naming references take precedence even when their text is empty; broken
  references allow the native fallback. Hidden explicitly referenced text is
  supported, following [Accessible Name computation](https://www.w3.org/TR/accname-1.2/#computation-steps).
  Live text, same-ID target replacement and ID changes are covered.
- A shared runtime guard checks direct native button/link `part="control"`
  owners after owner/nested renders settle. One warning/event per missing-name
  episode is retained; repair, disconnect and declaration-scope disposal clear
  it without clearing other diagnostics. Reconnect checks again. The guard
  never changes DOM, activation or focus and has no component-name branch.
- This is bounded name-presence checking, not a full AccName implementation.
  Complex/generated/owned/shadow naming and over-budget content are inconclusive
  rather than false failures. Browser role/name assertions remain the authority
  in the regression plays. Physical assistive-technology acceptance remains MW-11.
- Property pages, the full gallery and the release bundle demonstrate real
  external labels. Property controls expose the reference and shipped-page
  checks exercise warning/repair through both native modes and bundle delivery.
  The full-suite passive-chip assertion now agrees with MW-01: retained visible
  text on an unnamed generic span, without inventing a role or tab stop.
- No component-local behavior, CSS/token defaults, optional runtime capabilities,
  declaration versions, timeout or operation-budget changes were introduced.
  Existing inherited-theme, forced-color, menu and native-form behavior remains
  covered by the component stories and shipped icon checks.

Delivery validation:

- Runtime TypeScript build passes. The final isolated icon-button run passes all
  21 stories, including worker/fallback naming, synchronous warning-listener
  repair and connected-host scope disposal. The repaired list story file passes
  all six stories. The earlier focused icon/theme/menu run passed 36 tests.
- Uncached `verify-playgrounds --args='--icons-only'` and `--menus-only` both
  pass workspace source and isolated packed property/gallery/bundle delivery.
  Naming checks use browser role/name queries and the real property controls.
  The attribute inventory also exposed pre-existing missing `control-role` and
  ARIA-forwarding sample coverage; named radio-menu, current-page and unavailable
  disclosure examples now demonstrate those actual native contracts.
- Runtime/component builds, declarative/state/style/catalog and publication gates
  pass. The package remains 329 files with 59 canonical declarations. Component
  lint has zero errors and the existing 180 warnings; style checks cover 497
  canonical tokens and nine contour regressions. No CSS or theme ownership changed.

Whole-suite evidence has a remaining limit. An initial all-component run passed
414 of 415 tests and found the stale passive-chip name assertion, now corrected
and passing in isolation. Two subsequent full runs stopped progressing between
files without reporting an assertion failure and were interrupted; the verbose
attempt recorded 116 passing tests, including all six menu lifecycle stories.
A shell wall-clock discontinuity was observed during that attempt, without proof
that it caused the stall. The [TODO](../../../docs/todo.md) retains diagnosis as a
separate action. This closure does **not** claim a fully green final 415-test run,
WebKit or physical assistive-technology acceptance.
