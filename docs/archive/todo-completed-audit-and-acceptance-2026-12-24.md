# Completed audit and acceptance checklist — 2026-12-24

These 131 completed items and their verification notes come from the
[active checklist](../todo.md). Open findings, decisions and device
checks remain in that checklist. Fixture results do not grant adoption.

## Style contract verification

- [x] Reconcile the [five historical style findings](../../packages/cem-components/docs/forced-rich-label-implementation.md#verification-and-evidence)
  and test the workspace breakpoint against the generated container token.
  Cover wrong and missing tokens and literal spacing inside the query.
  Require both chip minimums, horizontal tab scrolling and the expansion
  body minimum reset. The full style gate passed 11 tests and audited
  59 primitives against 499 tokens. Five deliberate mutations failed
  in an isolated copy. Retain the original failure and the local logs
  under `dist/reports/style-contract-reconciliation-01/`.

## Priority chooser

- [x] Test [immediate active-list markers](../../packages/cem-components/docs/priority-active-markers.md)
  in isolation at Tab, Escape, consecutive chooser keys and after a veto.
- [x] Test [late patch protection through silent repeats](../../packages/cem-components/docs/priority-silent-repeat.md)
  with newer edits, recorded reversals and live keyboard input.
- [x] Trace [High clipping at initial focus and after local selection](../../packages/cem-components/docs/priority-chooser-geometry.md).
- [x] Test [fixture-only list reveal](../../packages/cem-components/docs/priority-chooser-reveal.md)
  at first focus and after local marker writes, including scroll scope and refusals.
- [x] Trace [Firefox 320px setup publications](../../packages/cem-components/docs/priority-setup-trace.md)
  through the first endpoint key on fresh and reused pages.
- [x] Test [delayed chooser publication through Home](../../packages/cem-components/docs/priority-home-response.md)
  against unheld controls and verify the newer Low edit survives.
- [x] Test [verified owner marker updates](../../packages/cem-components/docs/priority-owner-markers.md)
  with held and unheld responses, refusals and newer Home edits.
- [x] Check [initial Home immediately after Shift+Tab](../../packages/cem-components/docs/priority-initial-home.md)
  with and without both setup waits. Keep all 12 lost edits open.
- [x] Test [initial admission before showModal()](../../packages/cem-components/docs/priority-initial-admission.md)
  and verify newer Home edits survive late requests.
- [x] Trace [original list markers at Tab and Enter](../../packages/cem-components/docs/priority-initial-dense.md)
  before modal opening. Keep all 24 exposed failures open.
- [x] Test [initial local marker updates](../../packages/cem-components/docs/priority-initial-local.md)
  before input and change. All 96 changes aligned and 96 repeats stayed
  silent. Retain the 192 hidden keyup and 94 page-return failures.
- [x] Test [uninterrupted Tab, Enter, Shift+Tab and Home](../../packages/cem-components/docs/priority-launch-keys.md)
  at 320 and 1280 CSS px. All 48 rapid launches and 48 controls
  delivered Home and published Low once.
- [x] Compare [mouse and emulated touch launch hits](../../packages/cem-components/docs/priority-launch-pointer.md)
  against owner publication. All 96 delivered. Keep the 48 exposed
  rapid launcher marker failures open.
- [x] Test [trusted click markers](../../packages/cem-components/docs/priority-click-markers.md)
  before input and change, including refusal checks, silent repeats
  and newer edits. Retain eight hidden Chromium failures.
- [x] Trace [Escape and Done dismissal through reverse navigation](../../packages/cem-components/docs/priority-click-return.md).
  All 64 returns aligned. Retain 13 hidden Chromium settlement failures.
- [x] Trace [immediate original clicks after Shift+Tab](../../packages/cem-components/docs/priority-return-edit.md).
  All 32 repeats stayed silent and 64 endpoint edits published once.
  Retain six pre-commit and five post-repeat marker rollbacks.
- [x] Test [late High protection across both chooser revisions](../../packages/cem-components/docs/priority-high-protection.md).
  Each browser restored all 11 recorded patches. All 10 live patches
  were corrected. Keep the 14 hidden settlement failures open.
- [x] Compare [immediate and settled reopening after Low](../../packages/cem-components/docs/priority-low-reopen.md).
  Keep 32 rapid misses and four Firefox timeouts. All 64 delivered
  clicks started on Low. Retain one hidden original Low marker failure
  after High and both prior hidden Firefox High observations.
- [x] Replay [recorded High before reconciliation and after admission](../../packages/cem-components/docs/priority-high-entry.md).
  All 32 early cases aligned. Retain 32 forced first-focus mismatches,
  14 lost High edits and 12 duplicate Low publications.
- [x] Test [queued High after native opening](../../packages/cem-components/docs/priority-high-queue.md).
  No natural pre-click reversal in 32 trials. Keep 16 lost edits and
  16 extra Low publications from the controlled queue, three matching
  late reads and one hidden marker failure from the natural trials.
- [x] Compare the [fixture-only chooser guard for newer original captures](../../packages/cem-components/docs/priority-original-guard.md).
  Each engine prevented all 32 recorded reversals. Retain strict
  failures, matching reads and incomplete runs independently.
- [x] Trace [revision 5 High publication, dismissal and reverse navigation](../../packages/cem-components/docs/priority-high-return.md).
  Keep hidden Low failures separate from successful focus returns.
- [x] Test [fixture-only revision 5 marker correction](../../packages/cem-components/docs/priority-high-correction.md).
  Each browser restored three saved cases and refused 90 altered cases.
  Preserve live failures, incomplete profiles and raw worker results.
- [x] [Replay revision 2 Low before and after reverse focus](../../packages/cem-components/docs/priority-return-low.md).
  Keep the three natural failures separate from injected reads.
- [x] [Test verified newer dialog captures in the fixture guard](../../packages/cem-components/docs/priority-dialog-guard.md).
  Keep silent repeats separate from rejected requests and preserve
  guard-off results, legitimate updates and invalid provenance checks.
- [x] [Trace the 320px High value and marker mismatches](../../packages/cem-components/docs/priority-first-high.md).
  Preserve the plain scalar failure, both late marker publications
  and five successful marker protections separately.
- [x] [Test original scalar revision handoff across setup](../../packages/cem-components/docs/priority-scalar-handoff.md).
  Both engines prevented the recorded rollback. The 32 live trials
  did not reproduce that read after reverse focus.
- [x] [Replay the unstamped High read through trusted clicks](../../packages/cem-components/docs/priority-scalar-click.md).
  Seven High clicks went silent with the handoff off. All 16 clicks
  published with it on. Keep six superseded reads separate.
- [x] [Reconcile PS-01 against the acceptance contract](../../packages/cem-components/docs/priority-ps01-review.md).
  Controlled return results do not resolve immediate delivery.
- [x] [Pause paired implementation and fixture runs](../../packages/cem-components/docs/priority-ps01-review.md#paired-work-paused)
  and retain the ordinary pilot. PS-01 failed. PS-02 remains blocked.
  Keep rapid launcher delivery and the 12 unreached holds open.
  Preserve both request guards, both scalar checks, marker corrections,
  late patch protection, vetoes, list-only reveal and raw failures.
  Keep the unpaired chooser and native timing. Stop before shared changes.
  Keep settled entry separate from rapid modal activation.
  Keep native key handling, activation, dismissal and return intact.
  Preserve dense originals, selection, supplemental tooltips, batching,
  queued pair updates and native readiness. Keep the [scheduling stop](../cem-paired-selection-contract.md#scheduling-constraint),
  24 stale openings, 40 lost edits and 56 separate multiple-selection
  lost toggles open. No paired implementation or target-size exception
  is approved.

## Slider controls and split layout

- [x] [Verify native slider thumbs at close and coincident values](../../packages/cem-components/docs/slider-adjacency.md)
  in 168 browser profiles. Retain 224 pointer failures alongside the
  original hit evidence and 1,344 separate keyboard passes.
- [x] Check two incomplete Firefox edge releases independently. Preserve
  the original traces despite 20 complete repeats. Verify the evidence
  audit rejects altered or missing observations.
- [x] [Compare two independently reachable native slider tracks](../../packages/cem-components/docs/slider-split-tracks.md)
  in a fixture across the original 168 profiles. Check sizes, keyboard
  focus, non-crossing, hit routing and native form reset. Retain the
  224 shared-track failures and the separate two-track results.
- [x] Repeat the eight incomplete two-track Firefox observations
  separately and check that the comparison rejects altered evidence.
  The 80 complete repeats do not resolve the immediate gaps.
- [x] [Design an opt-in two-track layout](../../packages/cem-components/docs/slider-split-layout.md)
  with authored captions, shared interval paint, intrinsic label rows
  and unchanged native inputs, CEM token owners and default layout.
  The design review added no browser evidence or production behavior.
- [x] [Verify the approved distinct aria-label captions and focused
  native inputs through layout changes](../../packages/cem-components/docs/slider-layout-toggle.md).
  The isolated declaration passed 120 cases, including 480 switches,
  432 fallback requests and 1,140 trusted edits. Audit saved traces
  and reject altered identity, event, sizing and focus evidence.
- [x] Integrate `layout="split"` in canonical XHTML. Add colocated
  regression plays and [verify the canonical declaration](../../packages/cem-components/docs/slider-layout-toggle.md#canonical-regression-coverage)
  with the layout runner. Check live captions, diagnostics, RTL,
  wrapping, theme overrides and both forced-color rails. Each
  engine passed 60 keyboard cases and both 50/50 mouse drags.
- [x] Add layout radios, split and localized gallery pairs and an
  independent price form. [Verify source and installed examples](../../packages/cem-components/docs/slider-playgrounds.md)
  using the page gate, both 168-profile interaction matrices, thumb
  paint samples, larger text and separate Firefox repeats. Confirm
  native keyboard handling, inherited theme sizing and 20px
  super-compact controls at the default root size.
- [x] [Diagnose the three incomplete packaged Firefox mouse traces](../../packages/cem-components/docs/slider-firefox-traces.md).
  Add paired capture and offline review. Compare coordinates, scroll,
  native delivery and concurrent touch in shared and separate launches.
  Keep all raw failures and the 30 original focused passes separate.
- [x] [Isolate concurrent Firefox mouse and touch launches](../../packages/cem-components/docs/slider-firefox-traces.md#standard-runner-verification)
  and test scheduling, release-only scope and cleanup. Verify both
  widths from the five saved archives. All 168 packaged split profiles
  passed. Retain the shared-launch diagnostic, raw failures and separate
  successful repeats.
- [x] [Pilot a demo-only layout switch on the original price form](../../packages/cem-components/docs/slider-playgrounds.md#original-price-form-pilot).
  Exercise keyboard, label, mouse and emulated touch activation.
  Check edited values, retained inputs, native reset and serialization,
  shared default, CEM dimensions and label clearance. Preserve earlier
  failures and verify source and packaged pages separately.
- [x] [Review the price form switch label and neighboring targets](../../packages/cem-components/docs/slider-price-targets.md).
  Probe text and label gaps, verify both layouts, wrapped labels and
  all densities. Source and package each passed 1,008 activations.

## Action typography and gallery insets

- [x] [Trace super-compact Reset typography](../../packages/cem-components/docs/slider-reset-typography.md)
  against an unstyled native button, doubled root text, native page
  zoom and Firefox text-only zoom. Check the narrow frame, restore
  baseline dimensions and verify keyboard edits and reset.
- [x] [Compare D6 UI typography in an action fixture](../../packages/cem-components/docs/action-d6-comparison.md).
  Verify label wrapping, icon alignment, target spacing and native
  submit/reset across root overrides and native zoom. Retain the
  incomplete harness run and both sets of spacing and overflow findings.
- [x] [Compare stacked and inline icon labels in the narrow fixture](../../packages/cem-components/docs/action-d6-comparison.md#narrow-stacked-comparison).
  Check both fonts, RTL, wrapping, alignment, target spacing and native
  activation. Retain the failed stacked audit and earlier raw evidence.
- [x] [Trace the 158px form and compare reduced demo insets](../../packages/cem-components/docs/action-d6-comparison.md#narrow-demo-insets).
  Retain inline icons, both fonts, original controls, native behavior,
  super-compact sizing and raw failures.
- [x] [Pilot page-only 0.5rem padding on the original slider gallery](../../packages/cem-components/docs/slider-gallery-insets.md).
  Compare header, links, keyboard focus, shared and split prices and
  native reset. Keep failed runs and separate ready-header repeats.
- [x] [Test demo density below the original normal content boundary](../../packages/cem-components/docs/slider-gallery-insets.md#density-on-the-price-demo).
  Check both insets, native controls, the super-compact header and
  explicitly super-compact prices. Preserve the direct-content failures.

## Theme startup and standalone menu entry

- [x] [Trace Chromium's theme trigger from first paint to keyboard access](../../packages/cem-components/docs/slider-trigger-startup.md).
  Separate unmodified loads, delayed declarations and settled checks.
  Retain the raw failures and earlier spacing and glyph findings.
- [x] [Test the theme trigger readiness guard in a fixture](../../packages/cem-components/docs/slider-trigger-startup.md#fixture-only-readiness-guard).
  Separate absent and inert Tab skips. Verify unchanged focus at
  readiness, native activation without replay and super-compact sizing.
- [x] [Trace focus before Escape with matched guarded and unguarded activation](../../packages/cem-components/docs/slider-trigger-startup.md#what-removed-focus).
  Retain both original failures and separate early Tab skips.
- [x] [Test a fixture-only handoff from the focused empty menu before removing `tabindex`](../../packages/cem-components/docs/slider-trigger-startup.md#fixture-only-empty-menu-handoff).
  Verify native dismissal, blur, outside focus and reopening.
- [x] [Trace the nine missing-container cases and verify request lifetime](../../packages/cem-components/docs/slider-trigger-startup.md#entry-before-the-menu-container-exists).
  Keep the original records separate from the 11 fresh observations.
- [x] [Test fixture-only deferred menu entry before container creation](../../packages/cem-components/docs/slider-trigger-startup.md#fixture-only-deferred-menu-entry).
  Verify cancellation, replacement and fresh keyboard and pointer openings.
- [x] [Review standalone menu entry and explicit focus targets](../../packages/cem-components/docs/standalone-menu-entry.md).
  Compare both launcher placements, shared runtime and Theme fixture
  for keyboard, mouse and emulated touch activation.
- [x] Use the last eligible item in the first available group on
  delayed ArrowUp entry. Do not move focus again as items arrive.
- [x] [Test fixture-only standalone entry after resolving focus targets](../../packages/cem-components/docs/standalone-menu-entry.md#policy-fixture-results).
  Cover both launcher placements, `none`, valid and invalid targets,
  pointer entry, cancellation, replacement and reopening.
- [x] [Review first and last ARIA-disabled items in an isolated menu fixture](../../packages/cem-components/docs/standalone-menu-entry.md#aria-disabled-endpoints).
  Compare initial focus, arrow navigation and button and link guards
  with enabled controls and natively disabled endpoints.
- [x] Choose the first or last focusable item for automatic standalone
  entry, including when all items are ARIA-disabled.
- [x] [Test ARIA-disabled entry in ready and delayed menus](../../packages/cem-components/docs/standalone-menu-entry.md#aria-disabled-entry-fixture).
  Cover direct controls and projected buttons, preserve target
  precedence, cancellation and activation guards, and retain failures.
- [x] [Verify compiled dropdown, menu and item declarations in the fixture](../../packages/cem-components/docs/standalone-menu-entry.md#compiled-declaration-verification).
  Compare ARIA-disabled buttons, disabled links, activation guards
  and sizing against the unmodified runtime.
- [x] [Test the disabled-link focus exception in the compiled fixture](../../packages/cem-components/docs/standalone-menu-entry.md#disabled-link-exception).
  Cover delayed and link-only menus, preserve activation guards and
  sizing, and verify the exception boundaries in both browsers.
- [x] [Resolve the absent aria-disabled comparison diagnostic](../../packages/cem-components/docs/standalone-menu-entry.md#separate-template-diagnostic)
  on menu item buttons. Cover omitted, true, false and removed values
  in the component story and compare compiled controls with prior runs.
- [x] [Check standalone menu entry during guarded and unguarded Theme startup](../../packages/cem-components/docs/slider-trigger-startup.md#standalone-policy-during-theme-startup).
  Retain the missed reopening and separate consumption control.
  All 128 Escape checks passed with unchanged super-compact sizing.
  Tab skipped an absent trigger on 64 loads, with zero inert skips.
- [x] [Adopt shared standalone entry after native request processing](../../packages/cem-components/docs/standalone-menu-entry.md#shared-runtime-verification).
  Add permanent entry, cancellation and activation regressions.
  All 1,440 standalone cases, 252 compiled openings, 28 boundary
  checks and 57 browser stories passed. Super-compact rows retain
  `1lh`. The shared startup runs passed 31/31 held entries and
  32/32 in the separate control, with 128/128 Escape checks.
  Retain 62 absent-trigger skips, two direct visits and the earlier
  missed reopening separately.
- [x] [Trace rapid Enter → ArrowDown and Enter → Escape with immediate reopening](../../packages/cem-components/docs/slider-trigger-startup.md#rapid-keys-and-immediate-reopening).
  The trigger received 61/64 rapid arrows and all 64 rapid Escapes
  before processing. All 32 final rapid reopenings reached Light
  once. Keep the separate processing control, raw failures, earlier
  missed reopening and unchanged super-compact sizing on record.
- [x] [Test uninterrupted Enter → Escape → ArrowUp on the fully rendered Theme menu](../../packages/cem-components/docs/slider-trigger-startup.md#immediate-arrowup-reopening).
  All 32 pending requests cleared before reopening. System received
  focus once in every rapid, processed and standalone ArrowUp case.
  Native timing and super-compact sizing remain unchanged.
- [x] [Compare saved early Tab visits and trace stylesheet and render jobs in the startup fixture](../../packages/cem-components/docs/slider-trigger-startup.md#early-tab-timing-and-the-render-queue).
  Retain two direct visits and 158 saved skips. All 32 instrumented
  second Tabs arrived while the stylesheet preflight was queued.
  Keep the skips open and the readiness guard fixture-only.
- [x] [Compare full and reduced slider rendering in the startup fixture](../../packages/cem-components/docs/slider-trigger-startup.md#full-and-reduced-slider-rendering).
  All 32 reduced loads reached Theme readiness earlier. Retain 32
  absent skips, 16 inert skips, 15 zero-size Theme visits and the
  single usable visit. Index focus was zero-size on 58 of 64 loads.
- [x] [Test an earlier outer `cem-icon` declaration across both slider workloads](../../packages/cem-components/docs/slider-trigger-startup.md#earlier-icon-declaration-and-keyboard-timing).
  The full gallery's second Tab arrived 514 ms later with the
  visibility wait. Keep the outer declaration fixture-only.
- [x] [Compare the visible-index locator with an attachment-only control](../../packages/cem-components/docs/slider-trigger-startup.md#waiting-only-for-index-attachment).
  Retain 49 skips and 15 zero-size Theme visits in the attachment
  control. All 128 loads reported duplicate icon declarations.

## Icon ownership and registry boundaries

- [x] [Compare standalone and sibling icon buttons with one declaration owner](../../packages/cem-components/docs/icon-declaration-ownership.md).
  The page-owned fixture cleared startup duplicates in 24 loads.
  All 72 deliberate duplicates were refused. Keep the 35 zero-size
  visits out of 36 page-owned attempts and earlier raw failures.
- [x] [Review standalone, gallery and packaged icon ownership](../../packages/cem-components/docs/icon-dependency-review.md).
  Only 3 of 120 shared-header pages explicitly load the icon.
- [x] [Compare standalone and sibling fixtures with five real pages in the workspace and extracted npm archives](../../packages/cem-components/docs/icon-dependency-review.md#observed-registration-and-focus).
  Preserve the four original gallery timeouts and the separate
  extended observations. Both tags had live duplicate rejections.
- [x] [Review scoped dependency acquisition through existing loader APIs](../../packages/cem-components/docs/icon-scope-review.md).
  The first processing scope and relative resource base survive aliasing.
- [x] [Probe both registration orders, concurrent declarations, source bases, DOM visibility, removal, remount and disposal](../../packages/cem-components/docs/icon-scope-review.md#browser-evidence).
  Retain all eight second-runtime collisions from 14 browser documents.
- [x] [Isolate the false registry collision and verify legitimate remounts](../../packages/cem-components/docs/registry-alias-review.md).
  Eight unscoped replacements failed in the packed controls.
- [x] [Compare the registration-scope story, inline and icon aliases, owner moves and disposal in four fixture modes](../../packages/cem-components/docs/registry-alias-review.md#isolation).
  The bounded fixture restored all eight replacements and kept live
  duplicates rejected. Preserve raw failures and fallback warnings.
- [x] [Trace first alias admission, host visibility and style ownership across runtimes](../../packages/cem-components/docs/registry-admission-review.md).
  Separate runtimes admitted all 30 matching cross-owner claims.
- [x] [Compare packed and traced loaders across page, named, sibling and nested registries](../../packages/cem-components/docs/registry-admission-review.md#matched-results).
  All 68 pairs agreed. Keep the admissions, named-host failures
  and Firefox worker fallback observations open.
- [x] [Isolate named-registry remount visibility in one runtime](../../packages/cem-components/docs/registry-remount-review.md).
  Keep eight replacement failures open. All eight original reconnects worked.
- [x] [Compare installed declaration callbacks for inline and icon replacements and reconnects](../../packages/cem-components/docs/registry-remount-review.md#one-runtime-two-ways-to-remount).
  All 24 pairs matched. Keep previously refused hosts and their
  reconnection evidence separate from fresh host visibility.
- [x] [Review a bounded loader correction for aliases and named remounts](../../packages/cem-components/docs/registry-loader-review.md).
  Keep the original admission and visibility failures open.
- [x] Share the child scope across runtimes for the same parent
  scope object and named registry element in the fixture.
- [x] [Test bounded alias admission and remounts against the separate controls](../../packages/cem-components/docs/registry-loader-fixture.md#results).
  All 68 admission cases matched. Keep the package failures open.
- [x] [Compare inline and compiled ownership, stale loads and standalone keyboard paths](../../packages/cem-components/docs/registry-loader-fixture.md#additional-controls).
  Preserve duplicate rejection, style handoff, tooltip behavior
  and super-compact sizing.
- [x] [Test synchronous upgrades and failed definition rollback in the fixture](../../packages/cem-components/docs/registry-lifecycle-review.md#upgrade-and-rollback).
  Fresh declarations succeeded after rollback. Keep the same-element
  retry observation and previously refused host recovery separate.
- [x] [Test ancestry changes and attribute-only invalidation](../../packages/cem-components/docs/registry-lifecycle-review.md#registry-changes-and-style-handoff).
  Preserve duplicate rejection, style handoff and super-compact sizing.
- [x] [Generate nested SSR receipts and compare valid, missing, changed and replaced registry cases](../../packages/cem-components/docs/registry-lifecycle-review.md#server-receipts).
- [x] [Test full ancestry validation before SSR verification in the fixture](../../packages/cem-components/docs/registry-ancestry-review.md#what-the-fixture-checks).
  Preserve element-specific authority and both original failures.
- [x] [Compare publication after settlement, before definition with rollback and immediately after successful definition](../../packages/cem-components/docs/registry-ancestry-review.md#when-to-publish-verification).
  The final fixture adopted both valid cases and made no verification
  writes across 26 refusals. Keep the late adoption failures separate.
- [x] [Test filtered registry name and receipt observation before host insertion](../../packages/cem-components/docs/registry-style-review.md#lifecycle-comparison).
  All four stale styles cleared in the fixture. Retain the original failures.
- [x] [Compare attribute-only invalidation, restoration, alias handoff, batching and disposal](../../packages/cem-components/docs/registry-style-review.md#attribute-only-checks).
  All 94 paired steps preserved the rendered node and super-compact dimensions.
- [x] [Adopt the bounded shared loader correction](../../packages/cem-components/docs/registry-loader-adoption.md)
  and compare the built runtime with the approved fixtures in both browsers.
- [x] Test named ownership, first aliases, live duplicates, registry
  and receipt edits, style handoff and replacement in `LiveNamedOwners`.
- [x] Test page alias remounts, owner gaps and parent disposal in
  `PageAliasRemount`.
- [x] Refuse a page declaration moved into a named registry during
  loading in `ExternalDeclarationMovedDuringLoad`.
- [x] Verify nested SSR adoption and zero verification writes on
  same-name ancestor replacement and native definition failure in
  the template-module suite, including frames.
- [x] Align the declaration-shape test with the existing
  `focus-reveal` capability and rerun the unit suite.

## Dependency acquisition and rendering

- [x] [Design declaration-level acquisition for icons and buttons](../../packages/cem-components/docs/icon-dependency-design.md).
  Checked five dependency paths in workspace and saved package sources,
  bundle bases and distributed headers. Three historical audits retained
  their exact failures. No implementation or migration approved.
- [x] [Compare automatic and explicit ownership in isolated package fixtures](../../packages/cem-components/docs/icon-acquisition-review.md).
  Verify standalone and sibling buttons, individual and bundle sources,
  both gallery headers, Theme and navigation. All 60 measured controls
  kept their expected glyphs, resolved bases and super-compact dimensions.
- [x] Reverse source completion for both tags in flight and compare two
  runtimes with explicit owners in both orders. All eight reversed
  completions and four shared-root pairs passed.
- [x] Audit direct ownership, constructors, style identity and deliberate
  duplicates. The fixture accepted 24 late first claims and refused all
  64 deliberate duplicates. Keep the 68 packed startup diagnostics,
  incomplete pilot and historical failures separate.
- [x] [Compare mirror refusal in both orders, changed outgoing URLs
  and invalid targets](../../packages/cem-components/docs/icon-source-review.md#matched-results).
  The guarded fixture refused all 20 conflicts and 24 invalid targets.
- [x] [Test missing, limited, revoked and complete application grants](../../packages/cem-components/docs/icon-source-review.md#read-authority).
  All 16 guarded refusals and six permitted paths matched. Preserve
  the original fixture's eight target and 14 authority failures.
- [x] [Repeat the compatible ownership matrix with the fixture guards](../../packages/cem-components/docs/icon-source-review.md#compatibility-and-evidence).
  All 32 pairs passed. Keep packed failures separate.
- [x] [Cancel either or both borrowers during a shared read](../../packages/cem-components/docs/icon-lifecycle-review.md#pending-reads).
  All eight removed borrowers cancelled. Surviving roots shared one read.
- [x] Test stale completion after reinsertion, source change and queued
  removal. Four retries finished before the old response and two queued
  cancellations left the first claim intact.
- [x] [Check self-reference, paired cycles, concurrent roots and depth](../../packages/cem-components/docs/icon-lifecycle-review.md#cycles-and-depth).
  Six cycles and two over-depth chains were refused. Valid chains passed.
- [x] [Inject native definition failures and verify rollback](../../packages/cem-components/docs/icon-lifecycle-review.md#native-definition-failure).
  Eight retries preserved surviving children and refused eight duplicates.
  Keep the control's six leaked branches and eight unsuccessful retries.
- [x] [Rerun source authority and compatible ownership checks](../../packages/cem-components/docs/icon-lifecycle-review.md#regression-evidence).
  All 66 source pairs and 32 ownership pairs matched. Retain raw failures.
- [x] [Verify style handoff, last release and remount](../../packages/cem-components/docs/icon-handoff-review.md#owners-and-style-placement).
  All 14 owner sequences released their handles, preserved style identity
  and reacquired once. Six live or reserved duplicates were refused.
- [x] [Test registry changes, scope disposal and loss of read authority](../../packages/cem-components/docs/icon-handoff-review.md#scope-registry-and-authority).
  Check surviving borrowers and reject ineligible reconnects. All six
  pending attempts settled before the held response returned.
- [x] [Repeat cancellation, rollback, authority and ownership checks](../../packages/cem-components/docs/icon-handoff-review.md#retained-evidence).
  All 32 lifecycle, 66 source and 32 compatible pairs matched. Preserve
  earlier failures and the initial shared-owner audit assertion.
- [x] [Compare slow, missing and denied icon reads with native keyboard access](../../packages/cem-components/docs/icon-loading-review.md#keyboard-results).
  Record standalone label, projected content, supplemental tooltip, link,
  forced-color and super-compact results across 64 pairs. Keep the eight
  early skips separate from delayed icon access.
- [x] [Verify read authority and repeat the native link route](../../packages/cem-components/docs/icon-loading-review.md#read-authority-and-links).
  All 22 attempted denials stopped before transport. Retain six
  application link render refusals and both original reverse-route misses.
- [x] [Test independent native rendering with verified visible text](../../packages/cem-components/docs/icon-independent-review.md#results).
  All ten held requests kept the original focused control. All 40 successful
  loads matched packed dimensions. Keep three early Chromium skips open.
- [x] [Verify label precedence, preloaded denial and duplicate challenges](../../packages/cem-components/docs/icon-independent-review.md#fallback-and-authority).
  All 14 denied reads stopped before transport. All 104 deliberate
  duplicates were refused. Keep the four packed preloaded observations.
- [x] [Test explicit Unicode glyphs in the icon-only fixture](../../packages/cem-components/docs/icon-unicode-review.md#results).
  Check the native name, keyboard activation, handoff, dimensions and
  missing or denied reads. Preserve the two Chromium request-start skips.
- [x] [Verify exclusions, preloaded denial and duplicate rejection](../../packages/cem-components/docs/icon-unicode-review.md#rendering-and-authority).
  Retain the 14 excluded zero-width observations and failed pilots.
- [x] [Compare first Tab after button registration in both loaders](../../packages/cem-components/docs/icon-startup-review.md#method).
  Both loaders skipped 29 of 80. Visible focus reached 14 packed and
  51 independent controls. Preserve the three earlier visible-text and
  two Unicode Chromium request-start skips separately.
- [x] [Check native focus, read authority, duplicates and settled sizes](../../packages/cem-components/docs/icon-startup-review.md#verification).
  All 18 independent denials stopped before transport. All 198 duplicate
  challenges were refused. Keep pending and settled results separate.

## Bundle navigation and gallery headers

- [x] [Trace settled bundle-page Tab through Task and Shell](../../packages/cem-components/docs/icon-bundle-focus.md#native-route).
  Confirm early Firefox Draft focus and detachment on workspace and
  packaged pages. Preserve the original task → shell → task misses.
- [x] [Compare autofocus removal and inert Draft payloads in test responses](../../packages/cem-components/docs/icon-bundle-focus.md#checks-and-decision).
  Both restored header navigation. Enter focused Draft and Escape
  returned to Task in both browsers and deliveries.
- [x] [Wrap the bundle demo’s Draft input in an inert template and retain autofocus](../../packages/cem-components/docs/icon-bundle-focus.md#adopted-demo-repair).
  All 16 workspace and fresh package visits followed the header route.
  All eight traces verified Enter and Escape with unchanged sizing.
- [x] [Verify the adopted page without response substitutions](../../packages/cem-components/docs/icon-bundle-focus.md#verify-the-adopted-page).
  Keep the original Firefox failure audit separate.
- [x] [Trace first focus on real gallery headers with normal network completion](../../packages/cem-components/docs/icon-gallery-header-review.md#native-routes).
  Across 56 workspace and packaged visits, retain 18 zero-size link
  hits, 16 zero-size Theme hits and 16 absent-button skips. All eight
  settled routes passed separately.
- [x] [Compare stable text and literal glyph fallbacks on both gallery headers in a fixture](../../packages/cem-components/docs/icon-gallery-fallback.md).
  Verify continuous sampled visibility, single glyph handoff, native
  focus and unchanged super-compact sizing against the original traces.
  Retain the pilot sizing failures and the pre-insertion Tab skips.
- [x] [Test immediate Enter and Space on the visible Theme fallback](../../packages/cem-components/docs/icon-gallery-activation.md).
  Retain 14 missed action-gallery clicks before popup insertion.
  All 18 bound early clicks and 16 settled controls opened, focused
  Light and returned to Theme on Escape.
- [x] [Test dropdown-first Theme rendering](../../packages/cem-components/docs/icon-gallery-dropdown-first.md)
  in a fixture only. Compare native target availability, activation
  and focus order alongside pre-insertion Tab skips.
