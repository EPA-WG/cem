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
| Canonical target spacing and hit areas | **Chooser repeat tested, PS-01 review next** | The [Channel](../packages/cem-components/docs/fieldset-channel-pilot.md), [Reviewer](../packages/cem-components/docs/reviewer-chooser-pilot.md) and [Priority](../packages/cem-components/docs/priority-sequencing.md) pilots cover four of the [30 original controls](../packages/cem-components/docs/selection-row-alternatives.md). The [scalar revision experiment](../packages/cem-components/docs/priority-scalar-revision.md) avoided dense rollbacks across 216 guarded sequences. The [processing shortcut](../packages/cem-components/docs/priority-processing.md) passed 264/264 Chromium timing sequences in isolation. Ordinary processing missed seven. Earlier presses before the queued task remain open. The [shared focus guard](../packages/cem-components/docs/priority-refocus.md#shared-runtime) preserves outside focus and replacement focus. The [entry trace](../packages/cem-components/docs/priority-entry.md) found 23 missed edits during a pending Normal render. Separately settling Normal preserved 48/48 keyboard routes but left the opening values out of sync. The [guarded entry comparison](../packages/cem-components/docs/priority-guarded-entry.md) delivered all 48 rapid shortcut edits but clipped High by 2 CSS pixels. The [fixture-only reveal](../packages/cem-components/docs/priority-entry-scroll.md) cleared clipping in 96/96 entries. A [native dialog](../packages/cem-components/docs/priority-native-scroll.md) reproduced the late shifts on Done in both browsers. Preserve all six Firefox failures. The [focus comparison](../packages/cem-components/docs/priority-initial-focus.md) found 13 direct edits on the launcher and three delivered edits before the queued task. The [rapid second-choice fixture](../packages/cem-components/docs/priority-keyboard-changes.md) found 37 missed chooser edits that still produced the requested value on the original. The [consecutive-key comparison](../packages/cem-components/docs/priority-consecutive.md) reproduced stale markers before the third key. The [unmodified chooser](../packages/cem-components/docs/priority-open-chooser.md) reproduced marker lag, High clipping and 58 temporary live-value reversions. The [write trace](../packages/cem-components/docs/priority-chooser-writes.md) isolated 60 late dialog writes and two late reads of previously current values. The [fourth-key comparison](../packages/cem-components/docs/priority-fourth-edit.md) found 17 lost edits and 18 redundant repeats in 96 page-paced sequences without write tracing. The [consumption guard](../packages/cem-components/docs/priority-consumption.md) preserved 288/288 final selections in isolation. The [dense return check](../packages/cem-components/docs/priority-dense-return.md) lost 47/48 rapid changes in each setup. After successful dense edits, [native reopening](../packages/cem-components/docs/priority-native-reopen.md) preserved stale selections in 67/96 unmodified page-paced runs. The [dense-only replay fixture](../packages/cem-components/docs/priority-value-request.md) aligned 288/288 settled reopenings, but 283 early samples lagged. All 288 [immediate replay openings](../packages/cem-components/docs/priority-immediate-reopen.md) were stale, losing 120/144 changes and duplicating 125/144 repeats. With [fixture-only entry reconciliation](../packages/cem-components/docs/priority-entry-replay.md), all 96 fresh openings aligned. Five changes temporarily reversed and 41 ended with stale chooser markers. The [retained marker trace](../packages/cem-components/docs/priority-retained-markers.md) found zero marker operations in 61 publications across 33 reused changes with no request write. The [fixture correction](../packages/cem-components/docs/priority-marker-correction.md) aligned chooser markers in 144/144 rapid trials. Four originals stayed stale and eight late requests temporarily reversed the chooser. [Original replay](../packages/cem-components/docs/priority-original-replay.md) repaired eight unchanged-value cases and guarded two newer dense edits. All 528 main trials settled correctly. The [late chooser guard](../packages/cem-components/docs/priority-late-chooser.md) protected 28 newer edits. The [reopening reveal](../packages/cem-components/docs/priority-reopen-scroll.md) kept 240/240 selections visible. All 120 rapid changes still exposed a stale original on return. The [close fixture](../packages/cem-components/docs/priority-close-reconcile.md) aligned 672/672 launcher returns and respected 192 vetoes. Two older plain scalars temporarily reversed the original afterward. The [dense scalar guard](../packages/cem-components/docs/priority-dense-scalar.md) protected one live conflict and both historical model replays. The [second return](../packages/cem-components/docs/priority-second-return.md) published 240/240 changes and kept 239/240 repeats silent. Four dense-to-dense reversals recovered. Stale markers persisted in 133/480 trials. The [isolated replay](../packages/cem-components/docs/priority-dense-edit.md) prevented all four recorded dense reversals in both engines. The [live comparison](../packages/cem-components/docs/priority-dense-live.md) caught one guarded conflict and two unguarded reversals. All 480 final keys behaved as intended, with 157 settled marker mismatches. The [original marker trace](../packages/cem-components/docs/priority-dense-markers.md) linked 54 stale original selections to close-time DOM writes followed by current plans with no marker operations. Eleven late patches before the key recovered separately. The [fixture correction](../packages/cem-components/docs/priority-dense-correction.md) aligned 240/240 settled original lists. Keep its nine pre-key and 18 settled chooser mismatches. The [late patch fixture](../packages/cem-components/docs/priority-late-patch.md) protected all nine recorded cases in both browsers. All 240 originals agreed at focus, the final key and settlement. Twenty closed choosers retained entry markers after a repeat and dense change. The [chooser repeat fixture](../packages/cem-components/docs/priority-chooser-repeat.md) corrected all 20 in replay. Both lists settled correctly in 240/240 live trials. The closed chooser lagged in 53 early samples. Keep previous reversals, strict failures and clipping evidence open. The 12 earlier unreached delays and paired-selection acceptance remain open. One radio presentation and two time inputs remain candidates. The other 23 persistent listboxes lack an identified alternative. All canonical findings and the [56 rapid lost-toggle findings](../packages/cem-components/docs/selection-chooser-paired-verification.md) stay open. |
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

1. [Reconcile PS-01 evidence](../packages/cem-components/docs/priority-chooser-repeat.md#next-step)
   against the paired-selection contract. Separate initial activation,
   immediate reopening, return and settlement. Identify remaining failures
   on exposed controls and gaps in keyboard, pointer and delayed-work checks.
   Stop before shared behavior or scheduling decisions.

2. Keep native editing and physical-device/spoken accessibility acceptance
   separate. Completed family matrices are not a rerun queue; repeat a scope only
   for a relevant change, failure or unmet acceptance condition.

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

- [ ] After pushing the Priority chooser repeat fixture, clear context before
  the next isolated experiment (recommended). Do not clear during verification.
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
    - [ ] Separately reconcile the existing style gate's five unchanged-file
      findings: demo.css 1200px breakpoint and chip/tabs/expansion bindings in
      src/styles.css. The final audit repeats exactly those five findings after
      all build dependencies and nine verifier unit tests pass. Keep the raw
      gate failure; do not claim a full style pass.
    - [x] Fixture verified [autocomplete forced-color behavior](../packages/cem-components/docs/autocomplete-forced-contrast.md)
      in 32 profiles. Browser-only samples reproduced Firefox's 2.94:1 pair
      and Chromium's solid text blocks. The isolated candidate preserved
      all 288 paired option geometries, native selection and commit behavior.
    - [x] Adopt the select forced-active treatment for enabled active and
      hovered autocomplete options, including formatted labels.
    - [x] Fixture verified [compiled autocomplete paint](../packages/cem-components/docs/autocomplete-forced-contrast.md#compiled-verification)
      in 32 Firefox and Chromium profiles. All 80 highlighted text runs
      remained visible. The D0 pair inherited overrides, rich labels respected
      explicit overrides, and disabled and selected-only rows kept automatic
      adjustment. All 288 paired geometries and outlines matched, including
      super-compact. Native selection and 48 focused tests passed. Preserve
      the original failures and verify physical palettes separately.
    - [x] Pilot [larger Priority choices](../packages/cem-components/docs/priority-chooser-pilot.md)
      on the select property page. The nested normal-density boundary kept
      the original listbox at page density. No shared changes or exceptions.
    - [x] Fixture verified keyboard synchronization, Escape, Done, return focus
      and 68 settled profiles including pointer, text-spacing and forced-color
      checks. All 204 original option dimensions matched. Preserve the 192
      spacing candidates and the initial Firefox selected-state failure.
    - [x] Fixture recorded 24 stale first-frame selections on immediate opening
      separately from the settled checks. Both engines eventually caught up.
    - [x] Fixture reproduced [rapid second Priority losses](../packages/cem-components/docs/priority-second-edits.md#shipped-pilot)
      on 36/36 mouse and emulated-touch returns to the starting value. All
      36 rapid third choices and 72 synchronized sequences passed.
    - [x] Fixture confirmed 4/4 rapid Home/End returns lost despite trusted
      key delivery. Four rapid third choices and eight synchronized cases passed.
    - [x] Fixture evaluated [demo-owned synchronization](../packages/cem-components/docs/priority-second-edits.md#demo-owned-alternatives).
      Input and revision replay still lost edits. Conditional creation missed
      all eight immediate chooser hits. Keep raw and settled evidence separate.
    - [x] Fixture traced [Priority dialog preparation and owner updates](../packages/cem-components/docs/priority-sequencing.md)
      in Chromium and Firefox. Waiting for owner, surface and child missed
      all 24 rapid mouse hits. The isolated two-way handoff preserved 56
      rapid and 56 synchronized second edits with both controls retained.
    - [x] Fixture verified 64 unchanged choices without extra events. The
      live value was current in 24 first-frame samples, but the rendered
      selection remained stale in all 24. The 71 focused tests passed.
    - [x] Require live, visible and ARIA selection to agree before interaction.
      Document the [paired Priority design](cem-paired-selection-contract.md),
      including reverse edits, unchanged choices, focus and revision guards.
    - [x] Review the proposed owner-scoped opt-in for an isolated probe.
    - [x] Run the [PS-01 fixture](../packages/cem-components/docs/priority-task-feasibility.md)
      with owner, dialog and child work delayed independently. Rapid input
      can arrive before the first update task. Later renders can also undo
      agreement. Keep the 44 passing wait-for-open keyboard comparisons and
      eight stationary presentation samples separate from timing failures.
    - [x] Authorize an isolated test of selection updates at native entry
      and return outside the queued render.
    - [x] Run the [Priority boundary fixture](../packages/cem-components/docs/priority-modal-boundaries.md)
      with and without stale-write protection. The guarded variant passed
      211/212 rapid sequences with a settled reopen and 66/212 with immediate
      reopening. All 73 ordinary regression tests passed. Keep the eight
      stationary samples and earlier raw failures separate.
    - [x] Trace [pending child work](../packages/cem-components/docs/priority-child-work.md)
      in the immediate-reopen fixture. All 150 missed actions arrived inside
      a chooser wait. Changed choices queued 146 of those renders. Host
      mutations triggered four others. All 73 focused tests passed.
    - [x] Test the [selection-only Priority fixture](../packages/cem-components/docs/priority-selection-only.md)
      against the traced control. Immediate reopening passed 195/212 versus
      63/212. All 424 settled-reopen routes, four separate readiness checks
      and 73 focused tests passed. Keep the 12 unreached delays open.
    - [x] Trace the [Chromium dense rollback](../packages/cem-components/docs/priority-dense-rollback.md).
      The scalar model consumed an older value after the queued task. Late
      release reproduced 12/12 rollbacks and four next-press mismatches.
    - [x] Test the [paired scalar revision check](../packages/cem-components/docs/priority-scalar-revision.md)
      at consumption. No dense rollbacks in 216 guarded sequences. All
      168 rapid sequences passed. Ten controlled reopening misses remain.
    - [x] Verify joined edits, equal-value returns, direct author changes,
      explicit requests, unpaired controls and four native readiness checks.
    - [x] Trace the [ten remaining chooser waits](../packages/cem-components/docs/priority-chooser-mutations.md).
      Seven metadata-only batches followed rejected writes. Two of three
      value-bearing batches advanced the consumed scalar. Keep all ten
      original misses, eight new misses and earlier failures open.
    - [x] Test the [fixture-only metadata exception](../packages/cem-components/docs/priority-metadata-exception.md)
      after stale rejection. Both browsers preserved label, payload,
      accepted-value and unrelated-control updates with native settlement.
      Keep all 32 observation and seven skip-arm misses and pilots open.
    - [x] Verify [rejection and delivery boundaries](../packages/cem-components/docs/priority-metadata-exception.md#additional-publication-boundaries)
      for separate publications, unchanged revisions, coalesced markers
      and an unconsumed value. Both browsers passed all 12 controls.
      The two pending deliveries shared one render and both lists agreed.
    - [x] Test the [fixture-only processing shortcut](../packages/cem-components/docs/priority-processing.md)
      after scalar synchronization. Chromium passed 264/264 with the
      shortcut and 257/264 with ordinary processing. Retain the seven
      misses, the pilot, the [earlier pre-task failure](../packages/cem-components/docs/priority-metadata-exception.md#seven-remaining-presses)
      and the scheduling stop. No shared implementation is approved.
    - [x] Trace the [focus move after Escape](../packages/cem-components/docs/priority-focus.md).
      The original select's rendered hook takes focus back from the launcher.
      With the gallery runtime unchanged and a wait after Escape, focus
      moved in 12/12 Firefox checks and 12/12 Chromium checks.
    - [x] Test the [fixture-only stale refocus guard](../packages/cem-components/docs/priority-refocus.md).
      Both browsers preserved outside focus and genuine replacement.
      Keep all raw failures, including early opening and reopening,
      separate from successful returns.
    - [x] Adopt the [shared select refocus guard](../packages/cem-components/docs/priority-refocus.md#shared-runtime).
      All 76 focused tests and 24 browser controls passed, including native
      text selection, genuine replacements and dialog return. Preserve all
      raw failures and separate keyboard evidence.
    - [x] Trace [rapid Priority keyboard entry](../packages/cem-components/docs/priority-entry.md).
      All 20 Firefox and three Chromium traced misses overlapped chooser
      work for Normal. The separate settled-Normal control passed 48/48
      keyboard routes. All 144 live-value samples disagreed at native entry.
      Keep the earlier nine Firefox failures and all new raw evidence.
    - [x] Compare [guarded initial entry](../packages/cem-components/docs/priority-guarded-entry.md).
      The shortcut delivered 48/48 rapid edits and ordinary processing
      delivered 24/48. All 192 entry selections agreed. High was clipped
      by 2 CSS pixels in all 48 shortcut High cases. Six Chromium edits
      preceded task completion, including one with the shortcut.
    - [x] Test the [fixture-only selected-row reveal](../packages/cem-components/docs/priority-entry-scroll.md).
      All 96 reveal entries and 24 bottom-start controls showed the row at
      first focus. The reveal moved only the chooser. Keep all raw failures.
    - [x] Isolate [native dialog page shifts](../packages/cem-components/docs/priority-native-scroll.md).
      All 48 Home/End edits on Done moved the page. All 48 native listbox
      edits and 12 Escape-only controls kept it still. Retain the six
      historical Firefox failures and all raw timing evidence.
    - [x] Compare [initial Priority focus targets](../packages/cem-components/docs/priority-initial-focus.md)
      in the fixture. Rapid ordinary delivery was 19/24 unchanged, 18/24
      on Done and 11/24 with direct listbox focus. Retain all 27 failed
      sequences, partial runs and the separate page-load timeout.
    - [x] Test [rapid second choices and returns to Normal](../packages/cem-components/docs/priority-keyboard-changes.md)
      and replay the saved profiles. Keep delivery, publications, close
      markers and settlement separate. Preserve all raw failures.
    - [x] Test [consecutive edits in the open Priority chooser](../packages/cem-components/docs/priority-consecutive.md).
      Compare relative arrows with absolute Home/End, trace each actual
      target and replay the three-key results separately from two-key runs.
    - [x] Isolate [marker lag and clipping in the shipped chooser](../packages/cem-components/docs/priority-open-chooser.md).
      Replay rapid, page and ordered controls separately. The 288 comparison
      sequences converged after ordered settlement. Keep all earlier failures.
    - [x] Trace [temporary chooser rollback and recovery](../packages/cem-components/docs/priority-chooser-writes.md)
      across owner, dialog and chooser. Keep the 62 traced rollbacks
      separate from the earlier 58 observed at Escape.
    - [x] Test [fourth edits and same-choice presses during rollback](../packages/cem-components/docs/priority-fourth-edit.md).
      Check actual key targets, publications and final selection. Keep the
      288 passive and 288 traced sequences separate from the 48 pilot rows.
    - [x] Compare the [scalar revision guard at consumption](../packages/cem-components/docs/priority-consumption.md)
      with the unguarded chooser. Verify current writes separately. Keep the
      576 comparison rows, 32 current controls and 48 pilot rows distinct.
    - [x] Test [dense edits after Escape and Shift+Tab](../packages/cem-components/docs/priority-dense-return.md)
      against same-choice controls. Keep the 576 comparison sequences, 96
      additional traced cases and 48 pilot rows separate.
    - [x] Verify [native reopening after a successful dense edit](../packages/cem-components/docs/priority-native-reopen.md)
      at admission, first focus and the next key. Keep 384 comparison rows,
      96 traced rows and 48 pilot rows separate.
    - [x] Test [fixture-only dense revision replay](../packages/cem-components/docs/priority-value-request.md).
      Keep the 960 comparison rows separate from the two 48-row pilots.
      Replay fixed settled reopening. Consecutive edits still need the guard.
    - [x] Test [immediate reopening after a published dense edit](../packages/cem-components/docs/priority-immediate-reopen.md).
      All 576 main openings were stale at admission and first focus.
      Keep the 48 pilots and earlier settled controls separate.
    - [x] Compare [fixture-only entry reconciliation with queued dense replay](../packages/cem-components/docs/priority-entry-replay.md).
      Keep reused documents, fresh documents and pilots separate. Retain
      late request reversals, stale original values and marker failures.
    - [x] Trace [retained marker publication in the entry fixture](../packages/cem-components/docs/priority-retained-markers.md).
      Confirmed that a return to the previous plan can omit all marker
      writes. Preserve the incomplete pilots and strict failures.
    - [x] Verify [fixture-only marker correction after publication](../packages/cem-components/docs/priority-marker-correction.md).
      Keep the 144 rapid trials separate from 48 open-dialog controls and
      48 pilots. Check rejected writes and retained node identity in both browsers.
    - [x] Test [fixture-only chooser replay on the dense original](../packages/cem-components/docs/priority-original-replay.md).
      Verify unchanged-value repairs and newer dense edits with rapid,
      one-frame and controlled checks. Keep 96 pilots and all raw failures.
    - [x] Verify the [fixture-only late chooser guard](../packages/cem-components/docs/priority-late-chooser.md).
      Trace both render tokens and payload revisions. Keep 240 immediate
      trials separate from 96 open-dialog controls and 153 prior reads.
    - [x] Verify [list-only reveal on immediate reopening](../packages/cem-components/docs/priority-reopen-scroll.md).
      Compare 96 observation and 240 reveal routes plus four bottom-start
      controls. Preserve all raw failures and previous clipping evidence.
    - [x] Verify [fixture-only reconciliation of the original on close](../packages/cem-components/docs/priority-close-reconcile.md).
      Check both native returns, immediate reverse navigation, cancelled
      closes and post-return scalar reversals. Retain the observation arm.
    - [x] Test the [fixture-only dense scalar revision guard](../packages/cem-components/docs/priority-dense-scalar.md).
      Keep 432 browser trials separate from 416 prior model reads. Retain
      the unguarded reversals, clipping and all earlier raw failures.
    - [x] Test [changes and repeats after the second Escape](../packages/cem-components/docs/priority-second-return.md).
      Retain strict failures, duplicate publication and stale marker evidence.
    - [x] Replay the [four dense-to-dense reversals](../packages/cem-components/docs/priority-dense-edit.md)
      with the fixture guard off and on. Verify the next current write and
      a controlled return to the older endpoint on the same model.
    - [x] Compare the [dense edit guard with live keyboard input](../packages/cem-components/docs/priority-dense-live.md).
      Keep observed conflicts separate from trials without a conflicting read.
    - [x] Trace [original list markers](../packages/cem-components/docs/priority-dense-markers.md)
      across both closes, retained plans, published patches and DOM mutations.
    - [x] Test the [original marker correction](../packages/cem-components/docs/priority-dense-correction.md)
      after successful current publication with no marker operations.
    - [x] Test [late original patch protection](../packages/cem-components/docs/priority-late-patch.md)
      before the next dense key, including subsequent changes and repeats.
    - [x] Test [chooser correction after a silent repeat](../packages/cem-components/docs/priority-chooser-repeat.md)
      and a dense change. Check the current publication against the dense
      capture and entry writes, then verify both lists at settlement.
    - [ ] Reconcile [PS-01 coverage](cem-paired-selection-contract.md#verification-and-adoption)
      for initial activation, reopening and return. Distinguish hidden-peer
      lag from exposed failures. Identify the next unmet check before
      expanding the fixture.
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
      - [ ] Verify native paired-thumb adjacency at close/coincident values and
        physical touch/pen dragging separately. Preserve the original hit failures,
        trusted-hit and keyboard evidence, native selection and super-compact sizes.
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
        rows, tabs/tree, paginator actions and workspace popup rows open. Preserve
        thumb/paint-ownership limits and hybrid/unknown-device, physical-touch/AT
        boundaries; rectangular geometry or hit-testing is not conformance.
        Stop for any canonical policy change or new exception claim.
  - [ ] MW-11: publish a per-feature browser support/refusal matrix; run WebKit
        on a supported host and physical keyboard/touch plus NVDA/VoiceOver checks.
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
