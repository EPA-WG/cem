# Todo

This is the authoritative checklist for unfinished execution work. Product/module
sequencing lives in [roadmap.md](../roadmap.md); wishlist work lives in
[wishlist.md](wishlist.md).

## Categories and readiness

Reviewed 2026-12-15 against the active checklist and the reconciled MW-10 ledger.
This index describes readiness to proceed and the limits of existing acceptance;
it is not a new test run or a release-readiness claim. Parent/child checkboxes
and overlapping evidence must not be summed into a completion percentage.

**Ready next** means bounded work can proceed within existing policy.
**Open review** means findings remain unresolved; a policy change or exception
requires an owner decision. **Prerequisite-dependent** means the listed host,
device or external condition is needed. **Sequenced** means planned later work,
not a current blocker. **Conditional watch** activates on recurrence.
**Verified baseline** applies only to the recorded scope, not overall acceptance.

| Category | Readiness state | Next action or acceptance boundary |
| --- | --- | --- |
| Canonical components, theme contracts and demo UI | **Verified baseline** | Declarative migration and approved narrow/wide header repairs are complete. Preserve CEM REM tokens, native selection, supplemental tooltips and explicit super-compact sizing. Broader acceptance stays open under the [component audit](#component-web-audit-and-runtime-coupling). |
| Autocomplete forced colors | **Verified in emulation** | The [compiled repair](../packages/cem-components/docs/autocomplete-forced-contrast.md#compiled-verification) passed Firefox and Chromium checks. Chromium dark measured 4.5367:1. Physical high-contrast palettes remain unverified. |
| MW-10 demo-link ownership and interaction coverage | **Demo repair verified; bounded coverage complete** | Original-sample utility/form repairs pass 672 spacing, 672 pointer and 168 native-form conditions. CEM REM gaps and six utility links are preserved; the approved external-button width follows its container. The 210 sentence-link observations stay contextual. See the [repair](../packages/cem-components/docs/original-sample-demo-repair.md) and [ledger](../packages/cem-components/docs/mw10-coverage-review.md#open-coverage-and-ownership-work). |
| Canonical target spacing and hit areas | **Price form switch spacing reviewed. Shared-track access and three original Firefox traces open. Paired Priority work paused** | [Slider overlap](../packages/cem-components/docs/slider-adjacency.md) blocked all 84 left drags at 100/100. The [acceptance review](../packages/cem-components/docs/priority-ps01-review.md) records 43 rapid actions before the queued update and 32 missed clicks on immediate reopening. Keep the ordinary pilot and raw failures. PS-01 failed and PS-02 remains blocked. The [Channel](../packages/cem-components/docs/fieldset-channel-pilot.md), [Reviewer](../packages/cem-components/docs/reviewer-chooser-pilot.md) and [Priority](../packages/cem-components/docs/priority-sequencing.md) pilots cover four of the [30 original controls](../packages/cem-components/docs/selection-row-alternatives.md). One radio presentation and two time inputs remain candidates. The other 23 persistent listboxes lack an identified alternative. All canonical findings and the [56 rapid lost-toggle findings](../packages/cem-components/docs/selection-chooser-paired-verification.md) stay open. |
| Native editing and pointer failures | **Acceptance open; browser/device follow-up needed** | Retain Chromium rapid-tap/editing failures and Firefox paginator selection failures, including unreached conditions. Keep keyboard, settled geometry and deliberate-touch passes separate; stop before shared selection workarounds or timing-policy changes. See [raw failures](../packages/cem-components/docs/mw10-coverage-review.md#raw-failures-and-separate-positive-evidence). |
| Physical input, browser and spoken accessibility | **Prerequisite-dependent** | MW-05/MW-11, JAWS/VoiceOver, supported-host Safari/WebKit, physical touch/pen/IME, hybrid input and Back gestures need their recorded hosts/devices. Firefox/Orca locale retesting has an upstream prerequisite. Availability has not been rechecked by this categorization. See [native surfaces](#native-surface-delivery-follow-ups), [suggestions](#autocomplete-and-suggestions-design-for-cem-inputs) and [application acceptance](#cem-application-acceptance). |
| OS text scaling and future theme evaluations | **Initial opt-in/sample checks recorded; broader verification planned** | Existing working-tree changes record page opt-in and representative Chromium scaling checks. Broader browser/density/device coverage and future theme-policy evaluations remain in the [theme roadmap](../roadmap.md#cem-theme-follow-ups-from-modern-web-guidance). Historical zoom/spacing passes do not verify these new changes; pending proposals do not supersede current contracts. |
| Reproduced shared-runtime defects | **Verified baseline; listed repairs complete** | Guarded storage publication, checkpoint theme-choice fixtures, before-render diagnostic settlement and the resource-catalog inventory repair have recorded regressions. Do not reopen them merely because broader acceptance remains incomplete. See the [component audit](#component-web-audit-and-runtime-coupling) and [inventory diagnosis](../packages/cem-elements/docs/widget-inventory-diagnosis.md). |
| Studio/presentation and application contracts | **Delivery baseline accepted; broader runtime acceptance incomplete** | Preserve accepted delivery and recovery/privacy budgets. Cross-app routing, CEM storage-provider integration and locale-publication races remain beyond accepted designs and primitive probes. See [evidence and constraints](#evidence-and-standing-constraints) and [application acceptance](#cem-application-acceptance). |
| Shared keyboard navigation and adopting controls | **Sequenced implementation and consumer review** | Implement shared `keynav` and its fixtures; review suggestions, tabs and button-bar adoption with each control's focus/activation/IME semantics. These are one shared workstream, not duplicate navigation implementations. See [keynav](#separate-shared-keynav-capability) and [consumer review](#tab-bar-and-button-bar-shared-behavior-review). |
| Historical startup, network and aggregate failures | **Conditional watch** | Capture the failed request/phase/state on recurrence; passing retries do not establish causes. Includes worker allocation, Studio startup, component readiness, placement, legacy demos and retained header timeouts. See [native diagnostics](#native-and-release-follow-ups), [Studio watch](#studio-startup-failure-watch), [placement](#browser-failures-observed-during-placement-verification) and [legacy cases](#legacy-demo-case-coverage-after-presentation-delivery). |
| Component application WASM profile | **Sequenced; foundations complete, production profile deferred** | First assemble/measure compiled UI + JSON cart and clean-consumer loading. ABI/reachability, module extraction, loader, packaging, offline/recovery and parity/budget gates follow in order. Keep full-runtime defaults intact. See [ordered profile gates](#component-application-wasm-profile-separate-target). |
| Optional input feature expansion | **Request-gated** | Field-owned label/submission conversion, token completion and broader surface-provider adoption begin only when requested. Existing suggestions behavior is already implemented. See [input designs](#autocomplete-and-suggestions-design-for-cem-inputs). |
| Session handoff and architecture constraints | **Standing rules** | Use the completed ledger checkpoint for a context clear; resume from current todo and evidence. Declarative ownership, CEM theme principles, credential refusal and recovery limits remain constraints, not unfinished product features. See [handoff](#session-handoff-reminder). |

### Ready next, without reopening completed work

1. **Ready next.** Isolate [dropdown declaration timing on the action gallery](../packages/cem-components/docs/icon-gallery-dropdown-first.md#next-comparison)
   in a fixture only. Test an earlier page declaration with each host order.
   Verify duplicate rejection, binding at insertion, immediate Enter and Space,
   Escape and consecutive Tab skips. Preserve native timing, visible fallback,
   super-compact sizing and raw failures. Stop before adoption.

2. Keep native editing and physical-device/spoken accessibility acceptance
   separate. Completed family matrices are not a rerun queue; repeat a scope only
   for a relevant change, failure or unmet acceptance condition.

[Paired Priority work is paused](../packages/cem-components/docs/priority-ps01-review.md#paired-work-paused).
Keep the ordinary pilot. No further paired fixtures or design review are queued.

The [reconciled MW-10 ledger](../packages/cem-components/docs/mw10-coverage-review.md)
records completed families, raw failures and open canonical/device findings.
Keyboard, settled-state geometry and deliberate-touch evidence remain separate.
Field/choice, dialog/tooltip, collection/picker and navigation utility repairs
are complete. The [field/surface repair](../packages/cem-components/docs/field-surface-link-repair.md)
passes 3,696 geometry and 336 spacing conditions; its pointer matrix has 527
passes and one retained Chromium textarea failure. No blanket rerun or canonical
sizing change follows from that result.

Host/device acceptance proceeds when its prerequisites are available. Shared
keynav and the component WASM profile remain distinct sequenced workstreams;
conditional diagnostics activate on recurrence, and optional input expansion
requires a request. Do not restart completed component-family matrices merely
because the umbrella acceptance checkbox remains open.

## Evidence and standing constraints

<details>
<summary>Earlier Priority experiments retained for reference</summary>

The [scalar revision experiment](../packages/cem-components/docs/priority-scalar-revision.md) avoided dense rollbacks across 216 guarded sequences.
The [processing shortcut](../packages/cem-components/docs/priority-processing.md) passed 264/264 Chromium timing sequences in isolation.
Ordinary processing missed seven.
Earlier presses before the queued task remain open.
The [shared focus guard](../packages/cem-components/docs/priority-refocus.md#shared-runtime) preserves outside focus and replacement focus.
The [entry trace](../packages/cem-components/docs/priority-entry.md) found 23 missed edits during a pending Normal render.
Separately settling Normal preserved 48/48 keyboard routes but left the opening values out of sync.
The [guarded entry comparison](../packages/cem-components/docs/priority-guarded-entry.md) delivered all 48 rapid shortcut edits but clipped High by 2 CSS pixels.
The [fixture-only reveal](../packages/cem-components/docs/priority-entry-scroll.md) cleared clipping in 96/96 entries.
A [native dialog](../packages/cem-components/docs/priority-native-scroll.md) reproduced the late shifts on Done in both browsers.
Preserve all six Firefox failures.

The [focus comparison](../packages/cem-components/docs/priority-initial-focus.md) found 13 direct edits on the launcher and three delivered edits before the queued task.
The [rapid second-choice fixture](../packages/cem-components/docs/priority-keyboard-changes.md) found 37 missed chooser edits that still produced the requested value on the original.
The [consecutive-key comparison](../packages/cem-components/docs/priority-consecutive.md) reproduced stale markers before the third key.
The [unmodified chooser](../packages/cem-components/docs/priority-open-chooser.md) reproduced marker lag, High clipping and 58 temporary live-value reversions.
The [write trace](../packages/cem-components/docs/priority-chooser-writes.md) isolated 60 late dialog writes and two late reads of previously current values.
The [fourth-key comparison](../packages/cem-components/docs/priority-fourth-edit.md) found 17 lost edits and 18 redundant repeats in 96 page-paced sequences without write tracing.
The [consumption guard](../packages/cem-components/docs/priority-consumption.md) preserved 288/288 final selections in isolation.

The [dense return check](../packages/cem-components/docs/priority-dense-return.md) lost 47/48 rapid changes in each setup.
After successful dense edits, [native reopening](../packages/cem-components/docs/priority-native-reopen.md) preserved stale selections in 67/96 unmodified page-paced runs.
The [dense-only replay fixture](../packages/cem-components/docs/priority-value-request.md) aligned 288/288 settled reopenings, but 283 early samples lagged.
All 288 [immediate replay openings](../packages/cem-components/docs/priority-immediate-reopen.md) were stale, losing 120/144 changes and duplicating 125/144 repeats.
With [fixture-only entry reconciliation](../packages/cem-components/docs/priority-entry-replay.md), all 96 fresh openings aligned.
Five changes temporarily reversed and 41 ended with stale chooser markers.
The [retained marker trace](../packages/cem-components/docs/priority-retained-markers.md) found zero marker operations in 61 publications across 33 reused changes with no request write.
The [fixture correction](../packages/cem-components/docs/priority-marker-correction.md) aligned chooser markers in 144/144 rapid trials.
Four originals stayed stale and eight late requests temporarily reversed the chooser.
[Original replay](../packages/cem-components/docs/priority-original-replay.md) repaired eight unchanged-value cases and guarded two newer dense edits.
All 528 main trials settled correctly.
The [late chooser guard](../packages/cem-components/docs/priority-late-chooser.md) protected 28 newer edits.
The [reopening reveal](../packages/cem-components/docs/priority-reopen-scroll.md) kept 240/240 selections visible.
All 120 rapid changes still exposed a stale original on return.

The [close fixture](../packages/cem-components/docs/priority-close-reconcile.md) aligned 672/672 launcher returns and respected 192 vetoes.
Two older plain scalars temporarily reversed the original afterward.
The [dense scalar guard](../packages/cem-components/docs/priority-dense-scalar.md) protected one live conflict and both historical model replays.
The [second return](../packages/cem-components/docs/priority-second-return.md) published 240/240 changes and kept 239/240 repeats silent.
Four dense-to-dense reversals recovered.
Stale markers persisted in 133/480 trials.
The [isolated replay](../packages/cem-components/docs/priority-dense-edit.md) prevented all four recorded dense reversals in both engines.
The [live comparison](../packages/cem-components/docs/priority-dense-live.md) caught one guarded conflict and two unguarded reversals.
All 480 final keys behaved as intended, with 157 settled marker mismatches.

The [original marker trace](../packages/cem-components/docs/priority-dense-markers.md) linked 54 stale original selections to close-time DOM writes followed by current plans with no marker operations.
Eleven late patches before the key recovered separately.
The [fixture correction](../packages/cem-components/docs/priority-dense-correction.md) aligned 240/240 settled original lists.
Keep its nine pre-key and 18 settled chooser mismatches.
The [late patch fixture](../packages/cem-components/docs/priority-late-patch.md) protected all nine recorded cases in both browsers.
All 240 originals agreed at focus, the final key and settlement.
Twenty closed choosers retained entry markers after a repeat and dense change.
The [chooser repeat fixture](../packages/cem-components/docs/priority-chooser-repeat.md) corrected all 20 in replay.
Both lists settled correctly in 240/240 live trials.
The closed chooser lagged in 53 early samples.
Keep previous reversals, strict failures and clipping evidence open.
The 12 earlier unreached delays and paired-selection acceptance remain open.

</details>

The [2026-12-21 archive](archive/todo-completed-audit-and-acceptance-2026-12-21.md)
preserves the autocomplete forced-color and Priority chooser checks.

The [2026-12-15 archive](archive/todo-completed-audit-and-acceptance-2026-12-15.md)
preserves completed audit and acceptance items, including the chooser pilots,
browser checks and runtime repairs.

Completed checklist entries removed on 2026-12-06 are preserved in the
[audit and acceptance archive](archive/todo-completed-audit-and-acceptance-2026-12-06.md).
Open acceptance and diagnostic items remain below.

Completed work and verification evidence are preserved in the
[2026-10-31 snapshot](archive/todo-snapshot-2026-10-31.md).
Earlier history remains linked from that snapshot. Historical checkbox states
do not reopen completed work; adopted contracts remain in their design documents.

Completed application/command/localization designs, native menu experiments,
Studio work and component audit fixes are preserved in the
[2026-11-23 snapshot](archive/todo-snapshot-2026-11-23.md).
Its unchecked entries are historical; this file remains the active checklist.
The [virtual application design revision](archive/todo-completed-virtual-application-design-2026-11-23.md)
extends those proposals with embedded contexts, management and portable state.
The [insulation-first revision](archive/todo-completed-application-insulation-design-2026-11-24.md)
records native scope candidates, guarded browser APIs and `embed-page` parity.
The [command parameter form revision](../packages/cem-components/docs/command.md#nonmodal-parameter-forms)
resolves proposal review item 1. Chromium and Firefox native dialog checks
confirmed that the host could take focus, a sibling could be edited and a draft
could be submitted in both light DOM and an iframe. The two-editor runtime test exercises both same-ID forms and generated forms.
The [completed command checklist](archive/todo-completed-audit-and-acceptance-2026-12-06.md#resource-backed-command-verification) records selection and validation verification.
The [first display and lazy feature decision](../packages/cem-components/docs/application.md#first-display-and-lazy-features)
resolves review item 2 at proposal level. The acceptance scenario covers
first paint before hydration and independent feature loading, denial and disposal.
The [logical command route](../packages/cem-components/docs/command.md#logical-command-route-and-permissions)
records the adopted routing decision for review item 3. Projected-editor acceptance covers
observer and guard permissions, one executable claim, and private result delivery.
The [keyboard ownership decision](../packages/cem-components/docs/application.md#keyboard-ownership-across-apps)
resolves review item 4. Native focus delivery was checked in Chromium and Firefox
in light DOM and an iframe. Cross-app command routing still needs runtime coverage.
The [versioned Save As example](../packages/cem-components/docs/command.md#version-1-save-as-example)
resolves review item 5. Its `resources` containers group the English and French
entries. Native CEM-ML round-trip verification covers the example.
The [Save As profiles and destination privacy rules](../packages/cem-components/docs/command.md#save-as-across-hosts)
resolve review item 6. Native Chromium and Firefox probes confirmed capture of
an unsubmitted path. The two-editor runtime test also checks protected destination capture.
The [host-owned write outcome](../packages/cem-components/docs/command.md#host-owned-write-outcomes-and-reconciliation)
resolves review item 7. A checkpoint-coordinator probe covered owner replacement,
stale acknowledgment and trusted reconciliation. The two-editor runtime test covers late receipt delivery.
The archived command checklist records reconciliation and status-access verification.
The [persistence namespace](../packages/cem-components/docs/application.md#private-persistence-namespaces)
and [shared storage contract](../packages/cem-components/docs/application.md#shared-storage-access-and-commit-order)
resolve review item 8. The proposal covers hydration, scoped grants and commit
ordering. Browser probes cover the IndexedDB primitive. The CEM provider and
its acceptance scenarios remain implementation work.
The [locale publication contract](../packages/cem-components/docs/localization.md#locale-publication-and-command-dispatch)
resolves review item 9. It defines the acknowledgment set, dispatch and failure
rules, and immediate revocation. The race scenarios require runtime acceptance.
The [per-message localization](../packages/cem-components/docs/localization.md#per-message-language-and-formatting)
and [resource admission rules](../packages/cem-components/docs/localization.md#missing-resources-and-admission)
resolve review item 10. Native ICU, server and browser probes checked the
fallback plural and formatted label. CEM and spoken accessibility checks remain.
The [completion index](archive/todo-completed-index-2026-11-09.md) links the
evidence for retired checklist entries. The completed
[SSR follow-ups](archive/todo-completed-audit-and-acceptance-2026-12-06.md#browser-and-cli-ssr-follow-ups)
are historical; active acceptance and implementation work remains below.

Preserve accepted Studio functionality and presentation samples while addressing
the remaining shared-library and release diagnostics. Examples remain ordinary projects
with resources and configurations in the same workspace, without dedicated
example screens. Follow the [Studio milestone contract](cem-studio.md#next-delivery-milestone-user-owned-project-workspace).

Keep UI declarative in `cem-components` and Studio CEM-ML; reusable JavaScript
behavior belongs in `cem-elements`, and application JavaScript owns non-UI services
only. Alert the user before introducing a new shared JavaScript UI capability.
Apply the [canonical CEM theme principles](../packages/cem-theme/src/lib/tokens/index.md#core-cem-principles),
including inherited token ownership, accessibility and theme survivability.
Entered passwords or one-time codes continue to block recovery until explicitly
cleared by the user; automatic whole-Studio recovery remains disabled. Follow the
[credential privacy policy](committed-checkpoints.md#credential-privacy-policy-for-live-login-recovery).

Completed category indexes: [project builds and artifact previews](archive/todo-snapshot-2026-10-31.md#project-builds-and-artifact-previews),
[content-type/schema samples](archive/todo-snapshot-2026-10-31.md#studio-samples-supported-content-types-and-schemas)
and [Studio delivery](archive/todo-snapshot-2026-10-31.md#cem-studio-delivery-planning).

Preserve the [bounded project lifecycle](cem-studio.md#next-delivery-milestone-user-owned-project-workspace):
100 graph nodes / 1 MiB source and 20 history snapshots / 8 MiB. Authored ID
changes, aliases and expression-valued attributes remain source-only. Keep
credential recovery refusal, the aggregate 4 MiB checkpoint budget and separate
physical-device/spoken AT acceptance.

Amsterdam presentation delivery is accepted in the
[delivery archive](archive/todo-completed-amsterdam-delivery-2026-11-04.md).
Keep current acceptance and conditional diagnostic items below separate from it.

## Session handoff reminder

- Clear context between isolated experiments after verification and push.
  Resume from [Ready next](#ready-next-without-reopening-completed-work),
  the active checklist, the [paired chooser and credential results](../packages/cem-components/docs/selection-chooser-paired-verification.md),
  the [selection-row decision](../packages/cem-components/docs/canonical-selection-row-decision.md),
  [checkpoint verification](../packages/cem-elements/docs/typed-selection-checkpoint-verification.md),
  [guarded reset verification](../packages/cem-elements/docs/typed-selection-reset-verification.md),
  [interaction/reset verification](../packages/cem-elements/docs/typed-selection-interaction-verification.md),
  [typed input verification](../packages/cem-elements/docs/typed-selection-input-verification.md),
  [capture verification](../packages/cem-elements/docs/typed-multivalue-capture-verification.md), the adopted
  [contract](cem-typed-multi-value-contract.md),
  [native verification](../packages/cem-elements/docs/typed-multivalue-native-verification.md),
  [multiple-selection assessment](../packages/cem-components/docs/selection-chooser-multiple-assessment.md),
  [boundary verification](../packages/cem-components/docs/selection-chooser-form-boundary.md),
  [state/form evidence](../packages/cem-components/docs/selection-chooser-state-verification.md),
  [compiled repair evidence](../packages/cem-components/docs/forced-rich-label-implementation.md),
  [forced-color compiler investigation](../packages/cem-components/docs/forced-rich-label-compiler-investigation.md),
  [chooser repair evidence](../packages/cem-components/docs/selection-chooser-repair.md),
  [chooser visual diagnosis](../packages/cem-components/docs/selection-chooser-visual-diagnosis.md),
  [chooser process diagnosis](../packages/cem-components/docs/selection-chooser-process-diagnosis.md),
  [chooser prototype verification](../packages/cem-components/docs/selection-chooser-prototype.md),
  [selection-row decision brief](../packages/cem-components/docs/canonical-selection-row-decision.md),
  [original-sample demo repair](../packages/cem-components/docs/original-sample-demo-repair.md),
  [original-sample ownership review](../packages/cem-components/docs/original-sample-ownership-review.md),
  [original-sample verification](../packages/cem-components/docs/original-sample-interaction-verification.md),
  [retained original-sample pilots](../packages/cem-components/docs/original-sample-interaction-pilots.md),
  [narrow field/choice verification](../packages/cem-components/docs/field-spacing-320-verification.md),
  [verified demo link repair](../packages/cem-components/docs/field-surface-link-repair.md),
  [early link ownership review](../packages/cem-components/docs/field-surface-link-ownership-review.md),
  [reconciled coverage ledger](../packages/cem-components/docs/mw10-coverage-review.md),
  [navigation utility-link repair](../packages/cem-components/docs/navigation-utility-link-repair.md),
  [navigation ownership review](../packages/cem-components/docs/navigation-target-ownership-review.md),
  [utility-link repair](../packages/cem-components/docs/collection-picker-utility-link-repair.md),
  [collection/picker ownership review](../packages/cem-components/docs/collection-picker-target-ownership-review.md)
  and [navigation gap review](../packages/cem-components/docs/navigation-demo-gap-review.md).
  Preserve the earlier constraints and evidence in the
  [wide-header adoption](../packages/cem-components/docs/wide-toolbar-adoption.md),
  [wide-header REM review](../packages/cem-components/docs/wide-toolbar-rem-review.md),
  [three-row toolbar adoption](../packages/cem-components/docs/narrow-toolbar-adoption.md),
  [narrow-toolbar layout review](../packages/cem-components/docs/narrow-toolbar-layout-review.md),
  [inert-popup verification](../packages/cem-components/docs/theme-switch-inert-popup-verification.md),
  [header composition verification](../packages/cem-components/docs/index-header-composition-verification.md),
  [header-stability investigation](../packages/cem-components/docs/index-header-stability-investigation.md),
  [index link/navigation review](../packages/cem-components/docs/index-link-spacing-review.md),
  [playground-index verification](../packages/cem-components/docs/index-spacing-verification.md),
  [workspace native-touch diagnosis](../packages/cem-components/docs/workspace-coarse-touch-diagnosis.md),
  [workspace deliberate-touch coverage](../packages/cem-components/docs/workspace-deliberate-touch-verification.md),
  [workspace popup hit-testing](../packages/cem-components/docs/workspace-popup-hit-verification.md),
  [workspace demo spacing repair](../packages/cem-components/docs/workspace-demo-spacing-repair.md),
  [workspace spacing ownership review](../packages/cem-components/docs/workspace-spacing-ownership-review.md),
  [workspace spacing/pointer evaluation](../packages/cem-components/docs/workspace-spacing-pointer-evaluation.md),
  [source-editor deliberate-touch coverage](../packages/cem-components/docs/editor-deliberate-touch-verification.md),
  [source-editor coarse-touch diagnosis](../packages/cem-components/docs/editor-coarse-touch-diagnosis.md),
  [source-editor demo spacing repair](../packages/cem-components/docs/editor-demo-spacing-repair.md),
  [source-editor spacing ownership review](../packages/cem-components/docs/editor-spacing-ownership-review.md),
  [source-editor native-selection verification](../packages/cem-components/docs/editor-native-selection-verification.md),
  [editor caret-traversal diagnosis](../packages/cem-components/docs/editor-caret-traversal-diagnosis.md),
  [shared editor initialization repair](../packages/cem-components/docs/editor-initialization-repair.md),
  [source-editor pilot and investigation](../packages/cem-components/docs/editor-spacing-pointer-evaluation.md),
  [menu demo-spacing repair](../packages/cem-components/docs/menu-demo-gap-repair.md),
  [menu spacing ownership review](../packages/cem-components/docs/menu-spacing-ownership-review.md),
  [menu spacing/pointer verification](../packages/cem-components/docs/menu-spacing-pointer-evaluation.md),
  [settled/full-matrix verification](../packages/cem-components/docs/command-property-settled-verification.md),
  [command-property gap repair](../packages/cem-components/docs/command-property-gap-repair.md),
  [command-property gap diagnosis](../packages/cem-components/docs/command-property-gap-diagnosis.md),
  [command-property ownership review](../packages/cem-components/docs/command-property-spacing-ownership-review.md),
  [command-property verification](../packages/cem-components/docs/command-properties-spacing-pointer-evaluation.md),
  [complete repair matrices](../packages/cem-components/docs/choice-theme-gap-complete-matrices.md),
  [choice/theme demo-gap review](../packages/cem-components/docs/choice-theme-demo-gap-review.md),
  [complete choice/theme matrices](../packages/cem-components/docs/choice-theme-complete-matrices.md),
  [theme-switch follow-up](../packages/cem-components/docs/theme-switch-followup.md),
  [choice/theme verification](../packages/cem-components/docs/choice-theme-spacing-pointer-evaluation.md),
  [payload demo-gap review](../packages/cem-components/docs/payload-demo-gap-review.md),
  [payload-family verification](../packages/cem-components/docs/payload-spacing-pointer-evaluation.md),
  [preview demo-gap review](../packages/cem-components/docs/preview-demo-gap-review.md),
  [surface editing diagnosis](../packages/cem-components/docs/surface-editing-diagnosis.md),
  [preview-family verification](../packages/cem-components/docs/preview-spacing-pointer-evaluation.md),
  [demo-gap review](../packages/cem-components/docs/identity-demo-gap-review.md),
  [icon-gallery focus diagnosis](../packages/cem-components/docs/icon-gallery-focus-diagnosis.md),
  [text/icon/avatar handoff](../packages/cem-components/docs/identity-spacing-pointer-evaluation.md),
  [localhost network diagnosis](../packages/cem-components/docs/localhost-network-diagnosis.md),
  [layout demo-spacing handoff](../packages/cem-components/docs/layout-demo-gap-review.md),
  [native-editing diagnosis](../packages/cem-components/docs/target-spacing-demo-repair.md),
  this checklist and `CLAUDE.md`; inspect the current commit and working tree.
  Retain the raw Firefox native-select failure with separate keyboard evidence.
  Keep the Chromium center-tap failure visible; a shared caret workaround needs
  separate scope/physical-device confirmation.

## Component web audit and runtime coupling

- [ ] Resolve findings from the [CEM component web audit](../packages/cem-components/docs/modern-web-guidance-audit.md):
  - [ ] **Owner priority: preserve declarative components and generic runtime APIs.**
        Final clarification 2026-11-15: JavaScript is allowed in `cem-elements`
        for generic browser/HTML APIs and reusable declarative capabilities;
        production JavaScript is prohibited in `cem-components`. The earlier
        zero-browser-JavaScript interpretation, including removal of the generic
        runtime, is superseded. Shared framework code must not branch on specific
        CEM component tags or conceal component-specific controllers.
  - [ ] On recurrence of the silent between-file stall, capture the last
        running browser file and its worker state. The November run stopped
        after 116 passes, including all six menu stories. The historical
        cause remains unknown, and the shell wall-clock discontinuity still
        has no established link to it. The two-theme action contrast fixture
        passed 51 checks after its trusted-hover locator correction.

  - [ ] MW-05: finish spoken table/sort-header acceptance under the
        [native table contract](../packages/cem-components/docs/native-table-design.md).
    - [ ] Repeat the spoken table check with JAWS and VoiceOver when those
          hosts are available.
  - [ ] MW-10: measure coarse-pointer targets, spacing exceptions, text spacing,
        200% text resize and 320px reflow across themes/densities; preserve the
        explicitly content-sized super-compact profile and canonical token owners.
    - [x] Reconcile the [five historical style findings](../packages/cem-components/docs/forced-rich-label-implementation.md#verification-and-evidence)
      and test the workspace breakpoint against the generated container token.
      Cover wrong and missing tokens and literal spacing inside the query.
      Require both chip minimums, horizontal tab scrolling and the expansion
      body minimum reset. The full style gate passed 11 tests and audited
      59 primitives against 499 tokens. Five deliberate mutations failed
      in an isolated copy. Retain the original failure and the local logs
      under `dist/reports/style-contract-reconciliation-01/`.
    - [x] Test [immediate active-list markers](../packages/cem-components/docs/priority-active-markers.md)
      in isolation at Tab, Escape, consecutive chooser keys and after a veto.
    - [x] Test [late patch protection through silent repeats](../packages/cem-components/docs/priority-silent-repeat.md)
      with newer edits, recorded reversals and live keyboard input.
    - [x] Trace [High clipping at initial focus and after local selection](../packages/cem-components/docs/priority-chooser-geometry.md).
    - [x] Test [fixture-only list reveal](../packages/cem-components/docs/priority-chooser-reveal.md)
      at first focus and after local marker writes, including scroll scope and refusals.
    - [x] Trace [Firefox 320px setup publications](../packages/cem-components/docs/priority-setup-trace.md)
      through the first endpoint key on fresh and reused pages.
    - [x] Test [delayed chooser publication through Home](../packages/cem-components/docs/priority-home-response.md)
      against unheld controls and verify the newer Low edit survives.
    - [x] Test [verified owner marker updates](../packages/cem-components/docs/priority-owner-markers.md)
      with held and unheld responses, refusals and newer Home edits.
    - [x] Check [initial Home immediately after Shift+Tab](../packages/cem-components/docs/priority-initial-home.md)
      with and without both setup waits. Keep all 12 lost edits open.
    - [x] Test [initial admission before showModal()](../packages/cem-components/docs/priority-initial-admission.md)
      and verify newer Home edits survive late requests.
    - [x] Trace [original list markers at Tab and Enter](../packages/cem-components/docs/priority-initial-dense.md)
      before modal opening. Keep all 24 exposed failures open.
    - [x] Test [initial local marker updates](../packages/cem-components/docs/priority-initial-local.md)
      before input and change. All 96 changes aligned and 96 repeats stayed
      silent. Retain the 192 hidden keyup and 94 page-return failures.
    - [x] Test [uninterrupted Tab, Enter, Shift+Tab and Home](../packages/cem-components/docs/priority-launch-keys.md)
      at 320 and 1280 CSS px. All 48 rapid launches and 48 controls
      delivered Home and published Low once.
    - [x] Compare [mouse and emulated touch launch hits](../packages/cem-components/docs/priority-launch-pointer.md)
      against owner publication. All 96 delivered. Keep the 48 exposed
      rapid launcher marker failures open.
    - [x] Test [trusted click markers](../packages/cem-components/docs/priority-click-markers.md)
      before input and change, including refusal checks, silent repeats
      and newer edits. Retain eight hidden Chromium failures.
    - [x] Trace [Escape and Done dismissal through reverse navigation](../packages/cem-components/docs/priority-click-return.md).
      All 64 returns aligned. Retain 13 hidden Chromium settlement failures.
    - [x] Trace [immediate original clicks after Shift+Tab](../packages/cem-components/docs/priority-return-edit.md).
      All 32 repeats stayed silent and 64 endpoint edits published once.
      Retain six pre-commit and five post-repeat marker rollbacks.
    - [x] Test [late High protection across both chooser revisions](../packages/cem-components/docs/priority-high-protection.md).
      Each browser restored all 11 recorded patches. All 10 live patches
      were corrected. Keep the 14 hidden settlement failures open.
    - [x] Compare [immediate and settled reopening after Low](../packages/cem-components/docs/priority-low-reopen.md).
      Keep 32 rapid misses and four Firefox timeouts. All 64 delivered
      clicks started on Low. Retain one hidden original Low marker failure
      after High and both prior hidden Firefox High observations.
    - [x] Replay [recorded High before reconciliation and after admission](../packages/cem-components/docs/priority-high-entry.md).
      All 32 early cases aligned. Retain 32 forced first-focus mismatches,
      14 lost High edits and 12 duplicate Low publications.
    - [x] Test [queued High after native opening](../packages/cem-components/docs/priority-high-queue.md).
      No natural pre-click reversal in 32 trials. Keep 16 lost edits and
      16 extra Low publications from the controlled queue, three matching
      late reads and one hidden marker failure from the natural trials.
    - [x] Compare the [fixture-only chooser guard for newer original captures](../packages/cem-components/docs/priority-original-guard.md).
      Each engine prevented all 32 recorded reversals. Retain strict
      failures, matching reads and incomplete runs independently.
    - [x] Trace [revision 5 High publication, dismissal and reverse navigation](../packages/cem-components/docs/priority-high-return.md).
      Keep hidden Low failures separate from successful focus returns.
    - [x] Test [fixture-only revision 5 marker correction](../packages/cem-components/docs/priority-high-correction.md).
      Each browser restored three saved cases and refused 90 altered cases.
      Preserve live failures, incomplete profiles and raw worker results.
    - [x] [Replay revision 2 Low before and after reverse focus](../packages/cem-components/docs/priority-return-low.md).
      Keep the three natural failures separate from injected reads.
    - [x] [Test verified newer dialog captures in the fixture guard](../packages/cem-components/docs/priority-dialog-guard.md).
      Keep silent repeats separate from rejected requests and preserve
      guard-off results, legitimate updates and invalid provenance checks.
    - [x] [Trace the 320px High value and marker mismatches](../packages/cem-components/docs/priority-first-high.md).
      Preserve the plain scalar failure, both late marker publications
      and five successful marker protections separately.
    - [x] [Test original scalar revision handoff across setup](../packages/cem-components/docs/priority-scalar-handoff.md).
      Both engines prevented the recorded rollback. The 32 live trials
      did not reproduce that read after reverse focus.
    - [x] [Replay the unstamped High read through trusted clicks](../packages/cem-components/docs/priority-scalar-click.md).
      Seven High clicks went silent with the handoff off. All 16 clicks
      published with it on. Keep six superseded reads separate.
    - [x] [Reconcile PS-01 against the acceptance contract](../packages/cem-components/docs/priority-ps01-review.md).
      Controlled return results do not resolve immediate delivery.
    - [x] [Pause paired implementation and fixture runs](../packages/cem-components/docs/priority-ps01-review.md#paired-work-paused)
      and retain the ordinary pilot. PS-01 failed. PS-02 remains blocked.
      Keep rapid launcher delivery and the 12 unreached holds open.
      Preserve both request guards, both scalar checks, marker corrections,
      late patch protection, vetoes, list-only reveal and raw failures.
      Keep the unpaired chooser and native timing. Stop before shared changes.
      Keep settled entry separate from rapid modal activation.
      Keep native key handling, activation, dismissal and return intact.
      Preserve dense originals, selection, supplemental tooltips, batching,
      queued pair updates and native readiness. Keep the [scheduling stop](cem-paired-selection-contract.md#scheduling-constraint),
      24 stale openings, 40 lost edits and 56 separate multiple-selection
      lost toggles open. No paired implementation or target-size exception
      is approved.
    - [ ] Complete MW-10 text-spacing overrides, 200% text resize and 320px reflow
      across themes/densities.
      - [ ] Resolve field/choice native-editing acceptance after the MW-11
        physical-device confirmation. Preserve the failing center-tap assertion;
        stop for any shared caret or other production-policy decision. Also keep
        the link-repair batch's Light/compact, 320px Chromium coarse property-input
        failure separate from the original seven all-theme failures; geometry and
        keyboard passes do not resolve it.
      - [ ] Retain 224 collection select-row and 560 time-option observations as
        canonical super-compact spacing findings. No target exception is established;
        review any equivalent route explicitly before closure, and stop for a
        decision before changing canonical row or density policy.
      - [x] [Verify native slider thumbs at close and coincident values](../packages/cem-components/docs/slider-adjacency.md)
        in 168 browser profiles. Retain 224 pointer failures alongside the
        original hit evidence and 1,344 separate keyboard passes.
      - [x] Check two incomplete Firefox edge releases independently. Preserve
        the original traces despite 20 complete repeats. Verify the evidence
        audit rejects altered or missing observations.
      - [x] [Compare two independently reachable native slider tracks](../packages/cem-components/docs/slider-split-tracks.md)
        in a fixture across the original 168 profiles. Check sizes, keyboard
        focus, non-crossing, hit routing and native form reset. Retain the
        224 shared-track failures and the separate two-track results.
      - [x] Repeat the eight incomplete two-track Firefox observations
        separately and check that the comparison rejects altered evidence.
        The 80 complete repeats do not resolve the immediate gaps.
      - [x] [Design an opt-in two-track layout](../packages/cem-components/docs/slider-split-layout.md)
        with authored captions, shared interval paint, intrinsic label rows
        and unchanged native inputs, CEM token owners and default layout.
        The design review added no browser evidence or production behavior.
      - [x] [Verify the approved distinct aria-label captions and focused
        native inputs through layout changes](../packages/cem-components/docs/slider-layout-toggle.md).
        The isolated declaration passed 120 cases, including 480 switches,
        432 fallback requests and 1,140 trusted edits. Audit saved traces
        and reject altered identity, event, sizing and focus evidence.
      - [x] Integrate `layout="split"` in canonical XHTML. Add colocated
        regression plays and [verify the canonical declaration](../packages/cem-components/docs/slider-layout-toggle.md#canonical-regression-coverage)
        with the layout runner. Check live captions, diagnostics, RTL,
        wrapping, theme overrides and both forced-color rails. Each
        engine passed 60 keyboard cases and both 50/50 mouse drags.
      - [x] Add layout radios, split and localized gallery pairs and an
        independent price form. [Verify source and installed examples](../packages/cem-components/docs/slider-playgrounds.md)
        using the page gate, both 168-profile interaction matrices, thumb
        paint samples, larger text and separate Firefox repeats. Confirm
        native keyboard handling, inherited theme sizing and 20px
        super-compact controls at the default root size.
      - [x] [Diagnose the three incomplete packaged Firefox mouse traces](../packages/cem-components/docs/slider-firefox-traces.md).
        Add paired capture and offline review. Compare coordinates, scroll,
        native delivery and concurrent touch in shared and separate launches.
        Keep all raw failures and the 30 original focused passes separate.
      - [x] [Isolate concurrent Firefox mouse and touch launches](../packages/cem-components/docs/slider-firefox-traces.md#standard-runner-verification)
        and test scheduling, release-only scope and cleanup. Verify both
        widths from the five saved archives. All 168 packaged split profiles
        passed. Retain the shared-launch diagnostic, raw failures and separate
        successful repeats.
      - [x] [Pilot a demo-only layout switch on the original price form](../packages/cem-components/docs/slider-playgrounds.md#original-price-form-pilot).
        Exercise keyboard, label, mouse and emulated touch activation.
        Check edited values, retained inputs, native reset and serialization,
        shared default, CEM dimensions and label clearance. Preserve earlier
        failures and verify source and packaged pages separately.
      - [x] [Review the price form switch label and neighboring targets](../packages/cem-components/docs/slider-price-targets.md).
        Probe text and label gaps, verify both layouts, wrapped labels and
        all densities. Source and package each passed 1,008 activations.
      - [x] [Trace super-compact Reset typography](../packages/cem-components/docs/slider-reset-typography.md)
        against an unstyled native button, doubled root text, native page
        zoom and Firefox text-only zoom. Check the narrow frame, restore
        baseline dimensions and verify keyboard edits and reset.
      - [x] [Compare D6 UI typography in an action fixture](../packages/cem-components/docs/action-d6-comparison.md).
        Verify label wrapping, icon alignment, target spacing and native
        submit/reset across root overrides and native zoom. Retain the
        incomplete harness run and both sets of spacing and overflow findings.
      - [x] [Compare stacked and inline icon labels in the narrow fixture](../packages/cem-components/docs/action-d6-comparison.md#narrow-stacked-comparison).
        Check both fonts, RTL, wrapping, alignment, target spacing and native
        activation. Retain the failed stacked audit and earlier raw evidence.
      - [x] [Trace the 158px form and compare reduced demo insets](../packages/cem-components/docs/action-d6-comparison.md#narrow-demo-insets).
        Retain inline icons, both fonts, original controls, native behavior,
        super-compact sizing and raw failures.
      - [x] [Pilot page-only 0.5rem padding on the original slider gallery](../packages/cem-components/docs/slider-gallery-insets.md).
        Compare header, links, keyboard focus, shared and split prices and
        native reset. Keep failed runs and separate ready-header repeats.
      - [x] [Test demo density below the original normal content boundary](../packages/cem-components/docs/slider-gallery-insets.md#density-on-the-price-demo).
        Check both insets, native controls, the super-compact header and
        explicitly super-compact prices. Preserve the direct-content failures.
      - [x] [Trace Chromium's theme trigger from first paint to keyboard access](../packages/cem-components/docs/slider-trigger-startup.md).
        Separate unmodified loads, delayed declarations and settled checks.
        Retain the raw failures and earlier spacing and glyph findings.
      - [x] [Test the theme trigger readiness guard in a fixture](../packages/cem-components/docs/slider-trigger-startup.md#fixture-only-readiness-guard).
        Separate absent and inert Tab skips. Verify unchanged focus at
        readiness, native activation without replay and super-compact sizing.
      - [x] [Trace focus before Escape with matched guarded and unguarded activation](../packages/cem-components/docs/slider-trigger-startup.md#what-removed-focus).
        Retain both original failures and separate early Tab skips.
      - [x] [Test a fixture-only handoff from the focused empty menu before removing `tabindex`](../packages/cem-components/docs/slider-trigger-startup.md#fixture-only-empty-menu-handoff).
        Verify native dismissal, blur, outside focus and reopening.
      - [x] [Trace the nine missing-container cases and verify request lifetime](../packages/cem-components/docs/slider-trigger-startup.md#entry-before-the-menu-container-exists).
        Keep the original records separate from the 11 fresh observations.
      - [x] [Test fixture-only deferred menu entry before container creation](../packages/cem-components/docs/slider-trigger-startup.md#fixture-only-deferred-menu-entry).
        Verify cancellation, replacement and fresh keyboard and pointer openings.
      - [x] [Review standalone menu entry and explicit focus targets](../packages/cem-components/docs/standalone-menu-entry.md).
        Compare both launcher placements, shared runtime and Theme fixture
        for keyboard, mouse and emulated touch activation.
      - [x] Use the last eligible item in the first available group on
        delayed ArrowUp entry. Do not move focus again as items arrive.
      - [x] [Test fixture-only standalone entry after resolving focus targets](../packages/cem-components/docs/standalone-menu-entry.md#policy-fixture-results).
        Cover both launcher placements, `none`, valid and invalid targets,
        pointer entry, cancellation, replacement and reopening.
      - [x] [Review first and last ARIA-disabled items in an isolated menu fixture](../packages/cem-components/docs/standalone-menu-entry.md#aria-disabled-endpoints).
        Compare initial focus, arrow navigation and button and link guards
        with enabled controls and natively disabled endpoints.
      - [x] Choose the first or last focusable item for automatic standalone
        entry, including when all items are ARIA-disabled.
      - [x] [Test ARIA-disabled entry in ready and delayed menus](../packages/cem-components/docs/standalone-menu-entry.md#aria-disabled-entry-fixture).
        Cover direct controls and projected buttons, preserve target
        precedence, cancellation and activation guards, and retain failures.
      - [x] [Verify compiled dropdown, menu and item declarations in the fixture](../packages/cem-components/docs/standalone-menu-entry.md#compiled-declaration-verification).
        Compare ARIA-disabled buttons, disabled links, activation guards
        and sizing against the unmodified runtime.
      - [x] [Test the disabled-link focus exception in the compiled fixture](../packages/cem-components/docs/standalone-menu-entry.md#disabled-link-exception).
        Cover delayed and link-only menus, preserve activation guards and
        sizing, and verify the exception boundaries in both browsers.
      - [x] [Resolve the absent aria-disabled comparison diagnostic](../packages/cem-components/docs/standalone-menu-entry.md#separate-template-diagnostic)
        on menu item buttons. Cover omitted, true, false and removed values
        in the component story and compare compiled controls with prior runs.
      - [x] [Check standalone menu entry during guarded and unguarded Theme startup](../packages/cem-components/docs/slider-trigger-startup.md#standalone-policy-during-theme-startup).
        Retain the missed reopening and separate consumption control.
        All 128 Escape checks passed with unchanged super-compact sizing.
        Tab skipped an absent trigger on 64 loads, with zero inert skips.
      - [x] [Adopt shared standalone entry after native request processing](../packages/cem-components/docs/standalone-menu-entry.md#shared-runtime-verification).
        Add permanent entry, cancellation and activation regressions.
        All 1,440 standalone cases, 252 compiled openings, 28 boundary
        checks and 57 browser stories passed. Super-compact rows retain
        `1lh`. The shared startup runs passed 31/31 held entries and
        32/32 in the separate control, with 128/128 Escape checks.
        Retain 62 absent-trigger skips, two direct visits and the earlier
        missed reopening separately.
      - [x] [Trace rapid Enter → ArrowDown and Enter → Escape with immediate reopening](../packages/cem-components/docs/slider-trigger-startup.md#rapid-keys-and-immediate-reopening).
        The trigger received 61/64 rapid arrows and all 64 rapid Escapes
        before processing. All 32 final rapid reopenings reached Light
        once. Keep the separate processing control, raw failures, earlier
        missed reopening and unchanged super-compact sizing on record.
      - [x] [Test uninterrupted Enter → Escape → ArrowUp on the fully rendered Theme menu](../packages/cem-components/docs/slider-trigger-startup.md#immediate-arrowup-reopening).
        All 32 pending requests cleared before reopening. System received
        focus once in every rapid, processed and standalone ArrowUp case.
        Native timing and super-compact sizing remain unchanged.
      - [x] [Compare saved early Tab visits and trace stylesheet and render jobs in the startup fixture](../packages/cem-components/docs/slider-trigger-startup.md#early-tab-timing-and-the-render-queue).
        Retain two direct visits and 158 saved skips. All 32 instrumented
        second Tabs arrived while the stylesheet preflight was queued.
        Keep the skips open and the readiness guard fixture-only.
      - [x] [Compare full and reduced slider rendering in the startup fixture](../packages/cem-components/docs/slider-trigger-startup.md#full-and-reduced-slider-rendering).
        All 32 reduced loads reached Theme readiness earlier. Retain 32
        absent skips, 16 inert skips, 15 zero-size Theme visits and the
        single usable visit. Index focus was zero-size on 58 of 64 loads.
      - [x] [Test an earlier outer `cem-icon` declaration across both slider workloads](../packages/cem-components/docs/slider-trigger-startup.md#earlier-icon-declaration-and-keyboard-timing).
        The full gallery's second Tab arrived 514 ms later with the
        visibility wait. Keep the outer declaration fixture-only.
      - [x] [Compare the visible-index locator with an attachment-only control](../packages/cem-components/docs/slider-trigger-startup.md#waiting-only-for-index-attachment).
        Retain 49 skips and 15 zero-size Theme visits in the attachment
        control. All 128 loads reported duplicate icon declarations.
      - [x] [Compare standalone and sibling icon buttons with one declaration owner](../packages/cem-components/docs/icon-declaration-ownership.md).
        The page-owned fixture cleared startup duplicates in 24 loads.
        All 72 deliberate duplicates were refused. Keep the 35 zero-size
        visits out of 36 page-owned attempts and earlier raw failures.
      - [x] [Review standalone, gallery and packaged icon ownership](../packages/cem-components/docs/icon-dependency-review.md).
        Only 3 of 120 shared-header pages explicitly load the icon.
      - [x] [Compare standalone and sibling fixtures with five real pages in the workspace and extracted npm archives](../packages/cem-components/docs/icon-dependency-review.md#observed-registration-and-focus).
        Preserve the four original gallery timeouts and the separate
        extended observations. Both tags had live duplicate rejections.
      - [x] [Review scoped dependency acquisition through existing loader APIs](../packages/cem-components/docs/icon-scope-review.md).
        The first processing scope and relative resource base survive aliasing.
      - [x] [Probe both registration orders, concurrent declarations, source bases, DOM visibility, removal, remount and disposal](../packages/cem-components/docs/icon-scope-review.md#browser-evidence).
        Retain all eight second-runtime collisions from 14 browser documents.
      - [x] [Isolate the false registry collision and verify legitimate remounts](../packages/cem-components/docs/registry-alias-review.md).
        Eight unscoped replacements failed in the packed controls.
      - [x] [Compare the registration-scope story, inline and icon aliases, owner moves and disposal in four fixture modes](../packages/cem-components/docs/registry-alias-review.md#isolation).
        The bounded fixture restored all eight replacements and kept live
        duplicates rejected. Preserve raw failures and fallback warnings.
      - [x] [Trace first alias admission, host visibility and style ownership across runtimes](../packages/cem-components/docs/registry-admission-review.md).
        Separate runtimes admitted all 30 matching cross-owner claims.
      - [x] [Compare packed and traced loaders across page, named, sibling and nested registries](../packages/cem-components/docs/registry-admission-review.md#matched-results).
        All 68 pairs agreed. Keep the admissions, named-host failures
        and Firefox worker fallback observations open.
      - [x] [Isolate named-registry remount visibility in one runtime](../packages/cem-components/docs/registry-remount-review.md).
        Keep eight replacement failures open. All eight original reconnects worked.
      - [x] [Compare installed declaration callbacks for inline and icon replacements and reconnects](../packages/cem-components/docs/registry-remount-review.md#one-runtime-two-ways-to-remount).
        All 24 pairs matched. Keep previously refused hosts and their
        reconnection evidence separate from fresh host visibility.
      - [x] [Review a bounded loader correction for aliases and named remounts](../packages/cem-components/docs/registry-loader-review.md).
        Keep the original admission and visibility failures open.
      - [x] Share the child scope across runtimes for the same parent
        scope object and named registry element in the fixture.
      - [x] [Test bounded alias admission and remounts against the separate controls](../packages/cem-components/docs/registry-loader-fixture.md#results).
        All 68 admission cases matched. Keep the package failures open.
      - [x] [Compare inline and compiled ownership, stale loads and standalone keyboard paths](../packages/cem-components/docs/registry-loader-fixture.md#additional-controls).
        Preserve duplicate rejection, style handoff, tooltip behavior
        and super-compact sizing.
      - [x] [Test synchronous upgrades and failed definition rollback in the fixture](../packages/cem-components/docs/registry-lifecycle-review.md#upgrade-and-rollback).
        Fresh declarations succeeded after rollback. Keep the same-element
        retry observation and previously refused host recovery separate.
      - [x] [Test ancestry changes and attribute-only invalidation](../packages/cem-components/docs/registry-lifecycle-review.md#registry-changes-and-style-handoff).
        Preserve duplicate rejection, style handoff and super-compact sizing.
      - [x] [Generate nested SSR receipts and compare valid, missing, changed and replaced registry cases](../packages/cem-components/docs/registry-lifecycle-review.md#server-receipts).
      - [x] [Test full ancestry validation before SSR verification in the fixture](../packages/cem-components/docs/registry-ancestry-review.md#what-the-fixture-checks).
        Preserve element-specific authority and both original failures.
      - [x] [Compare publication after settlement, before definition with rollback and immediately after successful definition](../packages/cem-components/docs/registry-ancestry-review.md#when-to-publish-verification).
        The final fixture adopted both valid cases and made no verification
        writes across 26 refusals. Keep the late adoption failures separate.
      - [x] [Test filtered registry name and receipt observation before host insertion](../packages/cem-components/docs/registry-style-review.md#lifecycle-comparison).
        All four stale styles cleared in the fixture. Retain the original failures.
      - [x] [Compare attribute-only invalidation, restoration, alias handoff, batching and disposal](../packages/cem-components/docs/registry-style-review.md#attribute-only-checks).
        All 94 paired steps preserved the rendered node and super-compact dimensions.
      - [x] [Adopt the bounded shared loader correction](../packages/cem-components/docs/registry-loader-adoption.md)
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
      - [x] [Design declaration-level acquisition for icons and buttons](../packages/cem-components/docs/icon-dependency-design.md).
        Checked five dependency paths in workspace and saved package sources,
        bundle bases and distributed headers. Three historical audits retained
        their exact failures. No implementation or migration approved.
      - [x] [Compare automatic and explicit ownership in isolated package fixtures](../packages/cem-components/docs/icon-acquisition-review.md).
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
        and invalid targets](../packages/cem-components/docs/icon-source-review.md#matched-results).
        The guarded fixture refused all 20 conflicts and 24 invalid targets.
      - [x] [Test missing, limited, revoked and complete application grants](../packages/cem-components/docs/icon-source-review.md#read-authority).
        All 16 guarded refusals and six permitted paths matched. Preserve
        the original fixture's eight target and 14 authority failures.
      - [x] [Repeat the compatible ownership matrix with the fixture guards](../packages/cem-components/docs/icon-source-review.md#compatibility-and-evidence).
        All 32 pairs passed. Keep packed failures separate.
      - [x] [Cancel either or both borrowers during a shared read](../packages/cem-components/docs/icon-lifecycle-review.md#pending-reads).
        All eight removed borrowers cancelled. Surviving roots shared one read.
      - [x] Test stale completion after reinsertion, source change and queued
        removal. Four retries finished before the old response and two queued
        cancellations left the first claim intact.
      - [x] [Check self-reference, paired cycles, concurrent roots and depth](../packages/cem-components/docs/icon-lifecycle-review.md#cycles-and-depth).
        Six cycles and two over-depth chains were refused. Valid chains passed.
      - [x] [Inject native definition failures and verify rollback](../packages/cem-components/docs/icon-lifecycle-review.md#native-definition-failure).
        Eight retries preserved surviving children and refused eight duplicates.
        Keep the control's six leaked branches and eight unsuccessful retries.
      - [x] [Rerun source authority and compatible ownership checks](../packages/cem-components/docs/icon-lifecycle-review.md#regression-evidence).
        All 66 source pairs and 32 ownership pairs matched. Retain raw failures.
      - [x] [Verify style handoff, last release and remount](../packages/cem-components/docs/icon-handoff-review.md#owners-and-style-placement).
        All 14 owner sequences released their handles, preserved style identity
        and reacquired once. Six live or reserved duplicates were refused.
      - [x] [Test registry changes, scope disposal and loss of read authority](../packages/cem-components/docs/icon-handoff-review.md#scope-registry-and-authority).
        Check surviving borrowers and reject ineligible reconnects. All six
        pending attempts settled before the held response returned.
      - [x] [Repeat cancellation, rollback, authority and ownership checks](../packages/cem-components/docs/icon-handoff-review.md#retained-evidence).
        All 32 lifecycle, 66 source and 32 compatible pairs matched. Preserve
        earlier failures and the initial shared-owner audit assertion.
      - [x] [Compare slow, missing and denied icon reads with native keyboard access](../packages/cem-components/docs/icon-loading-review.md#keyboard-results).
        Record standalone label, projected content, supplemental tooltip, link,
        forced-color and super-compact results across 64 pairs. Keep the eight
        early skips separate from delayed icon access.
      - [x] [Verify read authority and repeat the native link route](../packages/cem-components/docs/icon-loading-review.md#read-authority-and-links).
        All 22 attempted denials stopped before transport. Retain six
        application link render refusals and both original reverse-route misses.
      - [x] [Test independent native rendering with verified visible text](../packages/cem-components/docs/icon-independent-review.md#results).
        All ten held requests kept the original focused control. All 40 successful
        loads matched packed dimensions. Keep three early Chromium skips open.
      - [x] [Verify label precedence, preloaded denial and duplicate challenges](../packages/cem-components/docs/icon-independent-review.md#fallback-and-authority).
        All 14 denied reads stopped before transport. All 104 deliberate
        duplicates were refused. Keep the four packed preloaded observations.
      - [x] [Test explicit Unicode glyphs in the icon-only fixture](../packages/cem-components/docs/icon-unicode-review.md#results).
        Check the native name, keyboard activation, handoff, dimensions and
        missing or denied reads. Preserve the two Chromium request-start skips.
      - [x] [Verify exclusions, preloaded denial and duplicate rejection](../packages/cem-components/docs/icon-unicode-review.md#rendering-and-authority).
        Retain the 14 excluded zero-width observations and failed pilots.
      - [x] [Compare first Tab after button registration in both loaders](../packages/cem-components/docs/icon-startup-review.md#method).
        Both loaders skipped 29 of 80. Visible focus reached 14 packed and
        51 independent controls. Preserve the three earlier visible-text and
        two Unicode Chromium request-start skips separately.
      - [x] [Check native focus, read authority, duplicates and settled sizes](../packages/cem-components/docs/icon-startup-review.md#verification).
        All 18 independent denials stopped before transport. All 198 duplicate
        challenges were refused. Keep pending and settled results separate.
      - [ ] Decide on URL and font-backed fallback before widening the trial.
      - [x] [Trace settled bundle-page Tab through Task and Shell](../packages/cem-components/docs/icon-bundle-focus.md#native-route).
        Confirm early Firefox Draft focus and detachment on workspace and
        packaged pages. Preserve the original task → shell → task misses.
      - [x] [Compare autofocus removal and inert Draft payloads in test responses](../packages/cem-components/docs/icon-bundle-focus.md#checks-and-decision).
        Both restored header navigation. Enter focused Draft and Escape
        returned to Task in both browsers and deliveries.
      - [x] [Wrap the bundle demo’s Draft input in an inert template and retain autofocus](../packages/cem-components/docs/icon-bundle-focus.md#adopted-demo-repair).
        All 16 workspace and fresh package visits followed the header route.
        All eight traces verified Enter and Escape with unchanged sizing.
      - [x] [Verify the adopted page without response substitutions](../packages/cem-components/docs/icon-bundle-focus.md#verify-the-adopted-page).
        Keep the original Firefox failure audit separate.
      - [x] [Trace first focus on real gallery headers with normal network completion](../packages/cem-components/docs/icon-gallery-header-review.md#native-routes).
        Across 56 workspace and packaged visits, retain 18 zero-size link
        hits, 16 zero-size Theme hits and 16 absent-button skips. All eight
        settled routes passed separately.
      - [x] [Compare stable text and literal glyph fallbacks on both gallery headers in a fixture](../packages/cem-components/docs/icon-gallery-fallback.md).
        Verify continuous sampled visibility, single glyph handoff, native
        focus and unchanged super-compact sizing against the original traces.
        Retain the pilot sizing failures and the pre-insertion Tab skips.
      - [x] [Test immediate Enter and Space on the visible Theme fallback](../packages/cem-components/docs/icon-gallery-activation.md).
        Retain 14 missed action-gallery clicks before popup insertion.
        All 18 bound early clicks and 16 settled controls opened, focused
        Light and returned to Theme on Escape.
      - [x] [Test dropdown-first Theme rendering](../packages/cem-components/docs/icon-gallery-dropdown-first.md)
        in a fixture only. Compare native target availability, activation
        and focus order alongside pre-insertion Tab skips.
      - [ ] Compare earlier page-level dropdown registration on the action
        gallery in a fixture with each host order. Keep duplicate rejection,
        native navigation and timing. Stop before changing shared behavior.
      - [ ] Resolve slider pointer access at overlapping and equal values.
        Stop before changing the single-track contract, native handling or sizes.
      - [ ] Verify physical touch dragging at close and equal values.
      - [ ] Verify pen dragging separately at close and equal values.
      - [ ] Retain 392 vertical-tab and 3,192 condensed-tree observations as open
        canonical target-spacing findings. CEM's explicit density policy explains
        their geometry but does not establish an external target exception. Keep
        keyboard evidence separate and stop before canonical sizing/policy changes
        or an equivalent-control/essential-presentation exception claim.
      - [ ] Retain super-compact paginator action spacing as an unresolved
        canonical finding: 13.33px actions and 4px gaps. Changing canonical spacing
        requires a separate owner decision; no conformance exception is established.
      - [ ] If network interruptions recur, decide host mitigation before
        changing network settings. Review a
        fixed Wi-Fi metric or WSL networking alternative and its routing impact;
        then rerun the same paired probe if approved. No host setting changes,
        automatic retries or longer readiness waits have been applied.
        Keep original interrupted reports and passing isolated runs separate
        from component interaction acceptance.
      - [ ] Keep Chromium rapid-tap selection failures open: 15 retained pointer
        failures and earlier pilot failures remain unresolved. Deliberate-touch
        coverage and independent keyboard passes do not close this browser issue;
        retain native selection pending browser/physical-touch follow-up.
      - [ ] Keep workspace native rapid-tap failures open for browser/physical-
        device follow-up: retain the 37 property-field and 42 gallery baseline
        failures plus 17 post-gap coarse-gallery failures. The native reproduction
        identifies no precise internal Chromium mechanism. Preserve native
        selection; keyboard, popup and deliberate-touch passes do not close this
        issue. No shared caret-reset or default delay is authorized.
      - Retained index startup misses are conditional diagnostic follow-ups:
        capture event/geometry evidence on recurrence; do not treat them as a
        request to rerun already-passing matrices. Native-input failures retain
        their separate physical-device/browser acceptance requirements.
        Also retain the two wide-adoption pre-render boundary timeouts. On
        recurrence, capture local requests/page errors and early document state;
        passing repeats do not establish their cause or authorize runtime changes.
      - [ ] Resolve remaining canonical hit-area/spacing findings before closing
        MW-10; the coverage ledger is reconciled, not accepted. Keep select/time
        rows, slider thumbs, tabs/tree, paginator actions and workspace popup
        rows open. Preserve thumb/paint-ownership limits and hybrid/unknown-device, physical-touch/AT
        boundaries; rectangular geometry or hit-testing is not conformance.
        Stop for any canonical policy change or new exception claim.
  - [ ] MW-11: publish a per-feature browser support/refusal matrix; run WebKit
        on a supported host and physical keyboard/touch plus NVDA/VoiceOver checks.
        Verify [autocomplete contrast](../packages/cem-components/docs/autocomplete-forced-contrast.md)
        with physical forced-color palettes and retain the original failures.
        Include the layout-sensitive Chromium center-tap editing reproduction;
        confirm physical-device behavior before deciding on shared caret recovery.
        Preserve the native assertion and the
        [script-free diagnostic](../packages/cem-components/docs/target-spacing-demo-repair.md).

## CEM application acceptance

- [ ] **Retest the Firefox and Orca live locale switch when Firefox refreshes
  AT-SPI language metadata.** While focus stays on the current field, switch
  the form locale, then move to the next field. Verify its English voice
  and confirm that the draft and focus survive the switch. On 2026-12-01
  Mozilla still listed the issue as open.
  [Mozilla's AT-SPI issue](https://bugzilla.mozilla.org/show_bug.cgi?id=2068657)

## Later work: shared foundations, diagnostics and release

All remaining topics below follow the Amsterdam delivery gates. Reuse their
completed native/worker/fallback foundations where the demonstration needs them;
do not make the presentation depend on finishing the reduced runtime, general
SSR pipeline, all optional modules or broad device acceptance. A concrete blocker
may be promoted with a link to its required checkpoint and a bounded regression.

## Native and release follow-ups

The [completion index](archive/todo-completed-index-2026-11-09.md#studio-and-release)
collects the completed native and Studio diagnostics. Use the original
assertions, deadlines and baseline evidence for any recurrence.

### Historical presentation-adjacent diagnostics

- [ ] Conditional allocation follow-up: if `worker-static-change`, `worker-method`
      or another rendering fresh allocation fails or times out again,
      retain the new per-worker/group phase trace and identify the stalled
      boundary before changing runtime behavior. The historical frozen 110/111
      result and the later `worker-method` 103/104 invocation remain unattributed.
      The isolated cases and final 104/104 invocation pass; a passing repeat is
      not a timing repair. Both media and text-storage/popup drivers now carry
      bounded phase capture. Preserve the original five-second deadline, complete-group
      revocation and static-preview refusal assertions. See the
      [diagnostic capture](archive/todo-completed-worker-allocation-diagnostics-2026-11-04.md)
      and [theme fixture verification](archive/todo-completed-theme-control-fixtures-2026-11-05.md#verification-and-allocation-follow-up).
      New evidence 2026-11-13: the navigation/recovery aggregate passed 58/59;
      complete live Login worker recovery failed at `allocate 2` with
      `CemProcessingWorkerTransportError` from the worker error callback. The
      sealed witness was 32,668 nodes, within the unchanged 32,768-node limit.
      All fallback cases and the isolated complete worker rerun pass (67.12 s).
      The transport failure remains unattributed; this rerun is not a timing
      repair, and no worker policy, deadline or checkpoint budget was changed.

## Declarative UI Architecture Correction

### Remaining declarative UI migration

The canonical component migration is complete. Keep these unresolved diagnostic
follow-ups separate from completed migration and checkpoint acceptance. Follow
the [declarative UI principle](declarative-ui-principle.md) and
[component development pattern](component-development-pattern.md).

- [ ] Conditional diagnostic follow-up: if slider property-page root readiness
      fails again, use the new failure capture to attribute it before changing
      behavior. One initial aggregate timeout remains unexplained; the unchanged
      source/packed gate, 20 reloads under load and final full gate pass. Passing
      repeats do not establish a cause or a specific slider fix.

- [ ] Conditional suggestions-controller follow-up: if
      `ProductionFieldsExternalSourcesAndTrustedAncestorResume` or
      `PlatformCloseCancelsPendingAndPreservesEditorRouting` fails again, retain
      the new story/preparation/row-map trace and attribute the actual boundary.
      Their October failures remain historically unattributed; the controlled
      archived fixture race is not claimed as proof of their cause. Preserve all
      assertions, native authority checks and original deadlines.

- [ ] Conditional diagnostic follow-up: if datepicker/suggestions failures
      recur during concurrent browser runs, capture their focus, dialog and
      processing state before changing behavior. Running the canonical cohort
      alongside the package gate produced two 30-second play timeouts and two
      following focus/open failures (262/266); the standalone cohort passes
      266/266 with unchanged deadlines and assertions. No runtime cause is
      attributed. Preserve this distinction in subsequent acceptance reports.

### Native-surface delivery follow-ups

- [ ] On recurrence of the ARIA probe's draft-worker initialization timeout,
      use its failed-request path and initialization phase/counters to attribute
      the loading boundary before changing the runtime. One follow-up run
      recorded `ERR_NETWORK_CHANGED` but no failed path; retain that
      [failure](archive/aria-browser-relations-network-failure-2026-11-05.json)
      separately from the passing six-case matrix. Preserve the 30-second
      deadline and every DOM/AX assertion; passing repeats are not attribution.

- [ ] Verify both pinned ARIA profiles with JAWS on a configured Windows host.
      Record the browser, OS and JAWS versions, exposed relations, details
      navigation, and valid and invalid announcements for native and
      literal controls. On 2026-12-01, Windows Sandbox failed to start on
      the available host before the JAWS installer ran.
      [Persistent fixtures](cem-element-aria-reference-profile.md#repeatable-chromium-accessibility-tree-probe)

- [ ] Verify both pinned ARIA profiles with Safari and VoiceOver on macOS and
      iOS. Record the versions, exposed relations, details navigation and
      valid and invalid announcements for native and literal controls.
      An Apple test host is still needed.
      [Persistent fixtures](cem-element-aria-reference-profile.md#repeatable-chromium-accessibility-tree-probe)

## Separate shared keynav capability

- [ ] Implement `keynav` as a separate shared `cem-elements` capability and have
      `composite-menu`, autocomplete/suggestions, tab bar and button bar reuse it.
      Share enable/disable inheritance, orientation/RTL, eligible-item traversal,
      wrapping and Home/End policies with one keyboard-event owner per group.
      Preserve each control's accessibility, focus and activation semantics:
      menus retain submenu behavior and focus restoration; suggestions retain
      editor focus, caret/IME handling and active-descendant navigation; tabs
      retain roving focus and their automatic/manual activation policy; button
      bars retain native activation and form behavior without invoking commands
      on focus movement. Keep dropdown/shared popup reuse separate from keyboard
      navigation ownership.
- [ ] Fixture: verify the shared navigation contract and each adopting control's
      focus/activation policy, including RTL, disabled/hidden and dynamically
      removed items, empty groups, inherited opt-out, and absence of duplicate
      key handling; preserve suggestions' editing/IME and native button/form keys.

## Autocomplete and suggestions design for CEM inputs

The shared controller, declarative field composition, native profiles and
host-integrated fixtures are implemented. Remaining acceptance uses the
[suggestions acceptance record](../packages/cem-components/docs/suggestions-acceptance.md)
and its repeatable device procedures; automated input does not establish
physical-device or spoken assistive-technology coverage.

- [ ] Review autocomplete/suggestions reuse of shared `cem-elements` `keynav`
      behavior together with `cem-dropdown` and its shared popup capabilities.
      Identify reusable navigation, disabled-item skipping and popup lifecycle
      contracts without duplicating handlers. Preserve combobox/listbox semantics,
      editor focus, caret, IME handling and active-suggestion announcements; menu
      focus movement must not replace the editable-field interaction contract.

- [ ] Complete physical touch/pen, real keyboard/IME, screen-reader and mobile
      viewport runs for both field providers. Record browser/OS/device/AT versions
      and exact outcomes. Verify tap preserves the editor/caret, pan scrolls,
      terminal IME keys neither select nor submit, and active-row/status
      announcements preserve the field's label/help. Run the plain overflow-box
      touch baseline: the automated gesture did not scroll it in this environment,
      and a wheel-scroll pass does not substitute for touch-pan evidence.

- [ ] Complete native datalist acceptance on remaining supported browser and
      device configurations. Run the Safari/WebKit picker procedure on a
      compatible host and record any browser-specific UI limits. Verify physical
      IME, mobile keyboard, and screen-reader navigation and announcements.
      Unsupported native UI preserves ordinary editing without a custom popup.

- [ ] Record supported-device Back/dismiss-gesture evidence before advertising
      platform close support. Use the host-enabled acceptance procedure; the
      ordinary local gallery supplies no platform-close authority. Verify one
      accepted request dismisses the admitted child, preserves text and parent
      state, and releases the watcher so normal navigation resumes. Existing
      Chromium protocol evidence does not establish physical Back/gesture support.

- [ ] **Only when requested:** design field-owned label/submission conversion,
      multiline/email-multiple token completion and full surface-provider
      adoption. Carry explicit value/provenance, selection/history, native
      semantics and relationship grants into each separate contract. Labels must
      not rewrite numeric values; token edits must preserve caret, separators and
      composition; one provider owns each adopted surface.

## Tab bar and button bar shared behavior review

- [ ] Evaluate shared `cem-elements` `keynav` reuse for tab-bar arrow navigation,
      orientation, RTL, Home/End and disabled-item skipping. Preserve tablist/tab
      semantics, roving focus and the tab activation policy. Consider
      `cem-dropdown`/shared popup reuse for overflow tabs while preserving selected
      tab state and focus restoration.

- [ ] Evaluate shared `cem-elements` `keynav` reuse for button-bar arrow navigation,
      orientation, RTL and disabled-item skipping. Preserve native button
      activation, form behavior and ordinary Tab navigation unless the declared
      group opts into composite navigation. Consider `cem-dropdown`/shared popup
      reuse for overflow or grouped actions without duplicate keyboard handlers.

## Studio startup failure watch

- [ ] On recurrence, attribute the public presentation Site Studio startup variance observed on
      version `c0833c4c-6820-4014-a44a-65aba2901282`: the first combined public
      gate exceeded the unchanged 30-second startup deadline with no reported
      page/HTTP/worker errors. A separate fresh direct startup settled in
      23,370 ms. Retain the failed attempt and network timing capture; passing
      repeats alone do not establish the cause. Preserve the existing deadline
      and full navigation/offline acceptance assertions.
      The complete HTTP/2 public gate passes; retain the separate default search
      QUIC/network-change failures when investigating default-transport behavior.
      Follow-up 2026-11-05: bounded monotonic request/worker capture now retains
      the initial startup boundary in public reports. Fresh complete application
      workflows pass with default and HTTP/2 transport (9,017 / 6,883 ms initial
      view settlement); these repeats do not establish the old timeout's cause.
      [Capture audit](archive/todo-completed-studio-startup-capture-2026-11-05.md).

- [ ] On recurrence, attribute the historical aggregate fallback entry-module
      fetch failure before changing the loader or test lifecycle. The old cohort
      passed 273/274 and an isolated rerun passed; current observed and fresh-cache
      full cohorts each pass 275/275. Use the
      [script/network/frame capture](studio-module-load-diagnostics.md) to retain
      the actual failed request and owning frame, add a failing cause-specific
      regression, then repair and rerun the complete cohort. Passing repeats and
      a later HTTP 200 do not establish the historical cause. Preserve recovery
      assertions/deadlines, credential refusal, user storage and the 4 MiB budget.

## Browser failures observed during placement verification

Preserve meaningful assertions and existing story/global deadlines. Capture
failing lifecycle state before changing readiness or runtime behavior; passing
repeats alone do not attribute a historical failure.

- [ ] On recurrence, attribute the historical aggregate-only data-table/set-URL and
      native suggestions pointer-tap deadlines recorded on 2026-10-08. Establish
      isolated controls, then capture the failing step under load. The separate
      pan-opening readiness defect and provider story split are complete; the
      final aggregate passed 487/487. Retain every tap, pan-cancellation and
      outside-focus assertion. See the
      [archived investigation](archive/todo-snapshot-2026-10-10.md#browser-failures-observed-during-placement-verification).
      Follow-up 2026-11-05: unchanged related cohort passes 20/20 and all three
      critical journeys pass in isolation. Both later traced ten-file cohorts
      pass 35/35. Passive phase/failure capture now survives the original runner
      deadline, verified by a deliberately held 30-second control. No historical
      cause is inferred from these passing controls; use the actual failed
      phase/state on recurrence. [Audit](archive/todo-completed-placement-journey-audit-2026-11-05.md).

- [ ] Investigate runtime aggregate instability on recurrence. The historical
      action-cutover run passed 311/312 stories: `Payload Css Readiness And
      Hydration` expected one style but observed zero; its complete 12-story
      file passed in isolation. Later reader-admission fixture corrections do
      not attribute a post-settlement missing style. A full playground run on
      2026-10-10 also hit the gallery sample-readiness deadline once; all 19
      galleries passed in isolation and the complete source/packed rerun passed.
      Use the verifier's component, URL, missing-host and runtime diagnostics;
      preserve the readiness assertion and reproduce before changing behavior.

## Legacy Demo Case Coverage (after presentation delivery)

The static readiness inventory and reproduced scoped-CSS, external-src, retry,
NPM and string-demo fixture corrections are complete. Remaining work is traced
recurrence attribution, not wholesale replacement of frame waits. See the
[current boundary inventory](browser-stabilization-review.tmp.md#reconciliation-of-the-remaining-readiness-inventory).
These historical investigations remain behind presentation functionality.

- [ ] Attribute the source-loaded cell-overrides stock sample's historical
      initial-warning timeout on traced recurrence. Retain its diagnostic target
      and current deadline. After refreshing packaged WASM, all 32 concurrent
      helper/real-component probes passed on 2026-10-08; warning publication took
      5.65–9.35 seconds under overlapping load without reproducing the failure.

- [ ] Capture declaration/render/worker state on recurrence of the location
      samples' 180-frame wait for both readers. Focused overlapping load passes
      without attributing the historical failure. Preserve exact per-card output
      and resource predicates; inspect authored instances and available lifecycle
      signals before changing the fixture. See the
      [NPM/location evidence](browser-stabilization-review.tmp.md#npm-and-location-readiness-under-overlapping-load).

- [ ] Capture HTTP's historical 300-frame initial article-count timeout using
      the existing opt-in lifecycle/per-card tracing, which rethrows the original
      error. Distinguish declaration/library startup, current rendering and
      future HTTP completion before choosing a correction. If startup polling
      is premature, await existing lifecycle settlement before checking each
      authored instance; preserve resource assertions and the 30-second story
      deadline. Traced follow-up workloads pass without reproducing the failure;
      see the [HTTP observation](browser-stabilization-review.tmp.md#http-startup-observation-without-a-reproduced-failure).

## Component application WASM profile (separate target)

After the Amsterdam delivery gates above, implement the
[profile design](cem-components-wasm-profile.md) and
[roadmap workstream](../roadmap.md#313-minimal-component-runtime-wasm-profile) as
an explicit bundle for `cem-elements` plus `cem-components`, leaving existing
full-runtime/CLI/Studio targets and defaults intact. Preserve every component
capability, shared UI ownership and the credential policy above. Establish fixed
size budgets from measurements before extraction is accepted. This remains a
separate component-library target.

Prioritize the app build/compiled-load boundary below over
broader benchmark and optional-authoring-module work. Start with shared compiled
UI + JSON for the shopping-cart app; the catalog remains the complete capability
inventory, not the minimum set loaded by every app.

Completed foundations: capability/size audit, compiled-template/JSON and CSS
prototypes, original island/input contracts, structural/type/dependency capsules,
versioned module/profile assembly, native CEMAPPD4 publication and mixed receivers,
actual generation census/retirement, and direct-query source/code/profile owners.
See the [native contracts](cem-native-schema-capsules.md),
[profile design](cem-components-wasm-profile.md) and
[completion history](archive/todo-snapshot-2026-11-01.md#component-application-wasm-profile-separate-target).
These establish native boundaries and bounded prototypes, not complete runtime
admission, production transport or linked-code omission.

The [native-provisioned byte endpoints](archive/todo-completed-query-endpoints-2026-11-01.md)
are complete for direct pure queries, including original native deployment owners,
independent pins, opaque per-heap tokens, native census and fresh worker/fallback
handoff. Default builds remain unchanged; application-specific bootstrap generation
and component admission remain gated.

The [rule/profile transport](archive/todo-completed-rule-profile-transport-2026-11-01.md)
now preserves complete custom sources, original code/profile owners and imported
rule leaves. Native CEMDP1 consumers bind their actual source fields/scopes. WASM
imported leaves remain guarded registrations until complete consumer installation;
they do not manufacture a datatype or infer a code grant from metadata.

Deferred execution gates, in order within this workstream:

- [ ] Assemble and measure the compiled-UI + JSON shopping-cart profile first.
  Add declarative shared GraphQL transport only if existing resource capabilities
  cannot express it; alert the user before implementing new shared JavaScript.
  Register the usable app as an ordinary Studio example project when complete,
  with real quantity/remove actions and build/preview/offline fixtures. No local
  UI JavaScript, fake action buttons or credential-policy bypass counts as done.
  - [ ] Connect the interactive selected application to an authorized Studio
        preview host and verify complete worker and fallback recovery and
        offline behavior.

- [ ] Extend the baseline with repeated cold/first-use latency, active-worker and
  aggregate host/native memory, all-capabilities/offline totals and clean npm
  consumer loading. Keep unavailable counters explicit. Preserve the matched
  before/after full-WASM acquisition evidence (worker two transfers to one;
  fallback one). Retain matched hashes/toolchains and fixed budget
  selection after the native boundary/prototype report, not an invented minimum.

  Browser-side fixture timing now supplements the original assertion wall time.
  The [readiness report and limits](cem-components-browser-readiness-timing.md)
  retain 29 passing collector/readiness tests, 40 original workflow observations
  and 120 complete PSS snapshots; hidden/incomplete controls and failed
  assertions cannot publish a result. Preserve historical archives and the
  separate metric definitions when extending these measurements.

  The [delivery/offline footprint audit](cem-components-offline-footprint.md)
  verifies all 59 canonical declaration assets separately from actual default
  and schema-assets Studio cache inventories. Five accounting/refusal fixtures
  and all 223/348/553 offline URL hashes pass. Cached response bodies total
  26.80/53.80/63.04 MiB; physical disk use, runtime memory and complete UI/format
  conformance are separate. Preserve original artifact hashes, scope limits,
  uncached files and the optional profile's duplicated native-body observation.

  - [ ] Measure cold loading and first use in clean npm worker/fallback consumers,
        checking asset closure and combined memory before selecting fixed budgets.
  - [ ] If the initial fallback/offline cart mutation or complete Studio recovery
        deadline recurs, use the original case/request/error and phase capture to
        attribute it before changing readiness or recovery deadlines.
  - [ ] On recurrence of the benchmark controls/fallback Apply-button visibility
        deadline, retain recorder state, page errors, native diagnostics and
        bounded markup to attribute it before changing behavior. The first smoke
        failure lacked this capture; later controls/full runs pass with the
        original deadline and do not establish its cause.

- [ ] Prove native call reachability and dynamic mode/provider/template closure
  alongside module extraction. Keep the conservative source matrix separate
  from linked-code omission evidence; map required source packs and compiled
  modules for each requested capability before moving its implementation.

- [ ] Define and prototype the versioned core/module ABI and capability catalog
  with native fixtures for one isolated optional operation and one importer
  feeding a retained component. Prove typed CEM-tree/source-owner handoff or
  original native reimport/recompile without cross-heap handles, JSON AST
  conversion or JavaScript parsing; retain types, namespaces/base URIs, ranges,
  diagnostics, cancellation and lease disposal. Keep a required parser in core
  until this boundary passes, and record the selected module-loading mechanism.
  Use editor paint/highlighting as the isolated-operation candidate and CSV
  feeding `cem-data-view` as the typed retained-data candidate from the audit.

- [ ] Split native dependency/registry/export roots behind a separate component
  profile; add proposed `cem_ql:build:wasm-components`. Keep existing full builds
  and rendering/admission/recovery guards unchanged. Add native fixtures and
  binary/import-graph evidence that optional compiled code and debug/tooling
  initialization are absent, rather than merely hiding their JavaScript exports.

- [ ] Add the reusable `cem-elements` module loader and proposed
  `cem-elements:build:components-runtime` target. Alert the user before new shared
  JavaScript capability implementation. Cover pinned ABI/version/hash/features,
  dependency closure, bounded deduplicated acquisition, worker/owned-fallback
  activation, exact-owner disposal and late/aborted/revoked publication. No
  Studio/component-local JavaScript loader workaround is allowed.

- [ ] Connect generated native requirements and existing declarative resource
  demand to module readiness/preload. Add fixtures for external/dynamic template
  languages, mode/resource changes, pending/failing demand, retry, concurrent
  consumers and source-editor selection/IME/focus preservation. Preserve current
  committed UI and exactly-once side effects; document explicit async readiness
  for this new entry point without silently changing existing synchronous APIs.

- [ ] Extract optional language/conversion/tooling modules one group at a time,
  with native and browser parity fixtures for each mapped component mode and
  original diagnostics/provenance. Reuse owned source packs for declarative
  schemas/formatters/colorizers; do not emit a separate WASM per source template
  or pull a monolithic full engine into every optional module.

- [ ] Add proposed `@epa-wg/cem-components:build:components-runtime` assembly and
  explicit package export/import-map wiring for declarations, matching shared
  core/loader/modules and theme dependencies. Add clean npm-consumer/bundler,
  standalone/subpath and full -> component -> full output/cache-isolation
  fixtures; assert one canonical core asset and no eager full-runtime dependency.

- [ ] Add offline/preload/update fixtures proving core-only installation fetches
  no optional modules or packs, explicit feature sets remain usable offline, and
  uncached offline demand fails without losing state or contacting an undeclared
  service. Preserve integrity, cache scope, native source authority and saved
  projects/drafts; never put credentials in public deployment caches.

- [ ] Enroll every optional endpoint, active work and retained owner in existing
  recovery groups. Add worker/fallback capture, drain, fresh-generation reimport,
  re-demand and lease/late-acknowledgment fixtures. Re-run entered-password/OTP
  refusal, require explicit clearing, keep automatic whole-Studio recovery off,
  and preserve the 4 MiB budget and all current deadlines.

- [ ] Run the complete catalog/mode, accessibility, theme/forced-color and shared
  component suites on full and component profiles without skipping capabilities
  or weakening assertions. Publish reproducible core/first-use/all-modules
  byte/latency/memory and duplication reports; enforce agreed fixed budgets,
  retained default builds and profile-specific optimizer/import/export checks.
  Document installation, demand, preload/offline choices and measured limits
  before advertising a minimum or considering a separate default-adoption step.
