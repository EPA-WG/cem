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
| MW-10 demo-link ownership and interaction coverage | **Demo repair verified; bounded coverage complete** | Original-sample utility/form repairs pass 672 spacing, 672 pointer and 168 native-form conditions. CEM REM gaps and six utility links are preserved; the approved external-button width follows its container. The 210 sentence-link observations stay contextual. See the [repair](../packages/cem-components/docs/original-sample-demo-repair.md) and [ledger](../packages/cem-components/docs/mw10-coverage-review.md#open-coverage-and-ownership-work). |
| Canonical target spacing and hit areas | **Three examples have larger choices. Further rollout needs a decision** | The [Channel](../packages/cem-components/docs/fieldset-channel-pilot.md) and [Reviewer](../packages/cem-components/docs/reviewer-chooser-pilot.md) pilots cover three of the [30 original controls](../packages/cem-components/docs/selection-row-alternatives.md). One radio presentation and two time inputs remain candidates. The 24 persistent listboxes lack an identified alternative. All canonical findings and the [56 rapid lost-toggle findings](../packages/cem-components/docs/selection-chooser-paired-verification.md) stay open. |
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

1. Investigate the [Firefox forced-color active autocomplete option](../packages/cem-components/docs/reviewer-chooser-pilot.md#follow-up).
   Separate the system Highlight pair from the repaired group-heading token.
   Check keyboard and pointer states in both browsers before deciding on any
   shared paint change. Preserve native selection, supplemental tooltips,
   super-compact sizing and raw failures.

2. The next same-page pilot candidate is the Priority single listbox on the
   select property page. Stop for a decision before expanding the pilot or
   claiming an exception.

3. Keep native editing and physical-device/spoken accessibility acceptance
   separate. Completed family matrices are not a rerun queue; repeat a scope only
   for a relevant change, failure or unmet acceptance condition.

Credential checkpoint guard

- [x] Resolve the [empty password-field refusal](../packages/cem-elements/docs/typed-selection-checkpoint-verification.md#separate-empty-credential-failure).
  The shared provider admits only its own exact generated `formControlId`.
  Worker and fallback fixtures verify foreign IDs, entered values, nonempty
  defaults, validity and stale event data. All eight focused stories pass.
  The [guard results](../packages/cem-components/docs/selection-chooser-paired-verification.md#credential-checkpoint-guards)
  retain the original failure separately.

The [original-sample demo repair](../packages/cem-components/docs/original-sample-demo-repair.md)
passes 672 text-spacing, 672 pointer and 168 native-form conditions, including
672 real GET submissions. All six utility links and 1,680 CEM group-gap samples
pass. The audit compares 38,136 native targets: only the 84 approved wide external
submitter widths differ; all heights and other native rectangles are unchanged.
The 516 historical hashes and eight pilot files remain intact. The latest ledger
checks 563 inputs, including 528 failure-report files; raw failures stay open.

The [ownership review](../packages/cem-components/docs/original-sample-ownership-review.md)
classifies 336 utility-link, 210 sentence-link and 56 demo-form observations.
All 96 fresh Light geometry conditions match the retained target identities and
candidate peers; 1,816 native super-compact dimensions and all 514 historical
report hashes are unchanged. No new candidate appears in the 336 sampled opened
submenu states. Preserve sentence prose and existing canonical findings.

The [original-sample verification](../packages/cem-components/docs/original-sample-interaction-verification.md)
passes both 672-condition matrices after the approved opt-in ancestor focus repair.
It records 7,896 fully visible focus checks, 63,000 exact control restorations and
3,360 trusted pointer activations. All 512 captured historical report hashes match.
The plaintext editor's default helper behavior, native selection, supplemental
tooltips and explicit super-compact sizing remain unchanged.

The [320px field/choice batch](../packages/cem-components/docs/field-spacing-320-verification.md)
passes all 1,344 conditions, including CEM REM/density and demo-gap checks,
2,352 focus checks and 75,348 exact control restorations. All 506 captured
historical report hashes match. Preserve the accepted wide evidence; neither
scope closes raw pointer failures or canonical target findings.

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

- [ ] After committing and pushing the Reviewer pilot, clear context before
  the next implementation (recommended). Do not clear during verification.
  Resume from the [Reviewer follow-up](../packages/cem-components/docs/reviewer-chooser-pilot.md#follow-up),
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
    - [x] Reconcile the coverage ledger from fixture registration and retained
      evidence: 122 native-enlargement pages, 118 dedicated interaction pages plus
      four original sample pages. The read-only audit checks 512 inputs, including
      485 failure-report files, without browser reruns or modifying old evidence.
      Record missing narrow field/choice spacing, original-sample interactions
      and early utility-link classification; canonical findings and raw failures
      remain open. See the [ledger](../packages/cem-components/docs/mw10-coverage-review.md).
    - [x] Classify early field/choice and dialog/tooltip links: 2,772 utility,
      504 Related choices list and 1,008 sentence observations across 22 pages.
      The read-only audit accounts for 3,696 historical conditions and preserves
      all 515 input hashes, including 485 failure-report files. No browser rerun,
      source repair or canonical exception; seven field-editing failures and
      2,744 closed / 224 open select-row findings stay open. See the
      [ownership review](../packages/cem-components/docs/field-surface-link-ownership-review.md).
    - [x] Repair 23 demo utility rows and six Related choices lists with existing
      theme spacing, preserving all 87 authored anchors and explanatory sentences.
      All 3,696 geometry conditions clear 3,276 grouped-link observations and
      preserve 158,256 native-target comparisons plus 2,744 canonical findings.
      Separate Light batches record 527 pointer passes / one retained Chromium
      textarea failure and 336 spacing passes with 15,780 exact restorations.
      All 493 historical report hashes match. Native selection, supplemental
      tooltips and super-compact sizing are unchanged; canonical findings remain
      open. See the [repair verification](../packages/cem-components/docs/field-surface-link-repair.md).
    - [x] Add 320px text-spacing interactions for the 16 field/choice pages.
      All 1,344 conditions pass with 2,352 focus checks, 75,348 control restorations
      and 4,872 demo gap samples using inherited CEM REM tokens. All 448 explicit
      super-compact conditions retain zero coupling floors; compact keeps its
      pointer gate. All 506 captured report hashes match. Preserve the accepted
      wide conditions, seven historical raw pointer failures, the separate repair
      failure and canonical select-row findings. See the
      [narrow verification](../packages/cem-components/docs/field-spacing-320-verification.md).
    - [x] Register dedicated spacing/pointer routes for the four original sample
      pages, including open nested menus. Initial Light spacing has 36 passes;
      pointer has 93 passes and three retained click-count fixture failures.
      Corrected coarse action/icon checks separately pass all 12 conditions.
      All 498 historical failure-report hashes match. See the
      [pilot findings](../packages/cem-components/docs/original-sample-interaction-pilots.md).
    - [x] Apply the approved demo scroll-region/focus-reveal wrappers. The icon
      repair passes six narrow Light/coarse spacing conditions with 1,332 control
      restorations; the initial action wrapper failed local visibility in both
      browsers with the viewport-only helper, repaired and verified below.
    - [x] Adopt ancestor-scrollport checks only for opt-in focus reveal, keeping
      plaintext-editor behavior unchanged. Approved on 2026-12-12.
    - [x] Add focused ancestor-scrollport regressions for nested axes, RTL,
      selection/inner-scroll preservation, top-layer escape, oversized controls
      and queued-work lifecycle guards; verify the unchanged default helper path.
      All four focused runtime stories pass (native and DOM-fallback paths);
      the new ancestor case failed before the repair. Both repaired galleries
      pass all 12 narrow Light/coarse pilot conditions across both browsers.
    - [x] Audit original-sample matrix configuration uniqueness, focus, control
      restoration, canonical density floors/guards, trusted pointer activation
      and retention of historical reports. Both matrices are complete and unique;
      all 512 captured historical hashes match.
    - [x] Complete original-sample interaction verification after the action repair:
      both all-theme matrices pass all 672 conditions, with 7,896 focus checks,
      63,000 restorations and 3,360 trusted activations. See the
      [verification](../packages/cem-components/docs/original-sample-interaction-verification.md).
      Keep the four initial narrow spacing failure
      configurations, diagnostic reruns, three raw click-count failures and the
      separate Chromium loopback `ERR_NETWORK_CHANGED` startup failure. The latter
      remains a conditional network watch; do not infer its physical cause.
    - [x] Review original-sample demo gaps and utility links: 336 utility-link,
      210 sentence-link and 56 demo-form observations. All 1,848 changed states
      have only repeated candidates; 336 opened submenu states add no new
      conflicts. Keep canonical findings open. See the
      [ownership review](../packages/cem-components/docs/original-sample-ownership-review.md).
      - [x] Add a source-backed ownership audit of retained conditions and changed
        states. All 96 fresh Light geometry conditions match; 1,816 native
        super-compact dimensions and all 514 historical report hashes are unchanged.
    - [x] Repair original-sample demo utility wrapping and Native forms spacing
      using shared classes and CEM REM tokens. Both 672-condition matrices pass;
      all six utility labels/destinations and native form semantics are preserved.
      The approved external submitter width follows its container; all heights
      and other native rectangles remain unchanged. See the
      [repair verification](../packages/cem-components/docs/original-sample-demo-repair.md).
      - [x] Add focused native-form checks for editing, reset, non-submitting
        commands, required validation, valid submission and external submitter
        overrides; retain failures separately from existing interaction routes.
        All 168 configurations pass in both baseline and text-spacing states,
        including 672 real GET submissions into new tabs.
      - [x] Audit repaired link destinations, CEM gaps, baseline native sizes,
        both complete matrices and historical failure-report retention: 1,680 gap
        samples, 38,136 native comparisons, 516 historical hashes and eight pilot
        files pass. The reconciled ledger checks 563 inputs / 528 failure files.
      - [x] Accept the external submitter following the new form's
        narrower intrinsic container at 1280px. Its height stays unchanged;
        normal width measures 620px → 348px and super-compact 524px → 296px.
        Approved on 2026-12-12; record it separately from unchanged native sizes.
    - [x] Prepare the [select/time-option decision brief](../packages/cem-components/docs/canonical-selection-row-decision.md).
      Keep 2,744 closed field, 224 opened field, 224 collection and 560 time-option
      observations separate. All are effective super-compact rows; 543 retained
      inputs, including 528 failure files, are unchanged. No browser rerun,
      canonical sizing change or target-exception claim.
    - [x] Choose the separate opt-in normal-density chooser prototype, approved
      2026-12-12. Preserve dense originals, native selection, tooltips and raw
      failures; stop before a new shared capability or another product decision.
    - [x] Add the isolated [selection-chooser prototype](../packages/cem-components/docs/selection-chooser-prototype.md)
      and focused browser fixture: 52 interaction assertion passes and 16 clean-exit
      layout passes, including 104 native submissions and 1,488 normal-target samples.
      Both calibrated interaction runs return tool exit 143 after complete teardown
      logs; preserve that unresolved process outcome separately.
      Unchanged-dialog native selection/undo and dense rectangles are preserved;
      543 historical inputs, 61 earlier prototype artifacts and 68 calibration
      artifacts retain their hashes.
      Keep the first Chromium matrix's exit-143 interruption and all pilot failures
      separate, including mislabelled early theme evidence and calibration assertion
      failures. No general equivalent-control exception is established.
    - [x] Diagnose the interaction runner/process exit-143 boundary with a focused
      [process observer and regressions](../packages/cem-components/docs/selection-chooser-process-diagnosis.md).
      Success, numeric failure/143, SIGTERM, launch failure, shell-after-child
      termination and retained-output protection pass. Fresh Chromium/Firefox
      matrices record 52 passes, 104 native submissions and independent child,
      shell and tool exits 0; natural Node exit has no active resources. All 187
      prior chooser artifacts and 543 historical inputs retain their hashes.
      Historical 143 causes remain unattributed; no browser/runtime repair is claimed.
      **Conditional watch:** use the observer if the symptom recurs; do not keep
      rerunning completed matrices to infer the cause of a historical outcome.
    - [x] Add focused root/container and option-paint diagnostic fixtures:
      [visual diagnosis](../packages/cem-components/docs/selection-chooser-visual-diagnosis.md).
      Ninety-six theme states verify the five-rule self-matching selector candidate;
      28 paint variants preserve dense geometry, state and native input selection.
      Chromium's missing glyphs reproduce without CEM; changing outlines or system
      color keywords does not clear its backplate. The Native-pair/adjustment
      candidate restores sampled glyphs with computed pair contrast 4.52–14.59:1.
      All 226 earlier chooser artifacts and 543 historical inputs are unchanged.
      Production sources remain unchanged; fixture failures stay separate.
    - [x] Apply the root-selector repair, build the theme and verify 48 production
      root/container states with nested overrides. Reconcile existing color/layering
      scrim table inventories; Phase 13 and compact-density checks pass.
    - [x] Adopt the approved canonical Native pair for enabled active/hovered
      timepicker options, retaining disabled automatic adjustment and selected
      outlines. Add the rich/disabled/hover probe and update the static forced-color
      fixture to the current popup geometry contract. Sixteen live browser profiles
      and four scheme/density paint profiles pass; see [repair evidence](../packages/cem-components/docs/selection-chooser-repair.md).
    - [x] Record the approved rich-label direction: canonical active colors own
      text/decorative backgrounds even when rich children have authored colors.
      Preserve the raw red/yellow failure and suppressed-rule candidate.
    - [x] Investigate the narrow forced-color exception with native characterization
      and a separate scoped browser candidate. Fifty-five native tests and eight
      corrected browser profiles pass, with both densities, inline colors/gradient,
      disabled/inactive rows, native input identity/selection and explicit-important
      precedence. Retain the accessible-name timeout and first matrix's source-order
      mismatch; [investigation evidence](../packages/cem-components/docs/forced-rich-label-compiler-investigation.md).
    - [x] Adopt the exact three-property reset bundle under a proven forced-active
      guard for declaration/shared CSS only, approved 2026-12-13. Preserve instance
      suppression, inline-important/user overrides and specificity/scope limits.
    - [x] Implement the approved exception with failing native tests first, inspect
      emitted WASM CSS and apply the canonical select repair. All 101 focused native
      checks and eight production browser profiles pass, including both densities,
      inherited overrides, rich/disabled options, native form state and unchanged
      geometry. Dense originals and all retained raw evidence remain intact;
      [implementation and verification](../packages/cem-components/docs/forced-rich-label-implementation.md).
    - [x] Restore the fixed markup-WASM size gate by sharing existing CSS tree
      lookups during LTO. Final markup/runtime outputs are 26,195,226 / 24,901,479
      bytes; public interfaces and the strict 26,214,400-byte limit are unchanged.
      All 101 focused native checks and eight final browser profiles pass. Retain
      the initial exit-143 attempt and both oversized builds separately.
    - [ ] Separately reconcile the existing style gate's five unchanged-file
      findings: demo.css 1200px breakpoint and chip/tabs/expansion bindings in
      src/styles.css. The final audit repeats exactly those five findings after
      all build dependencies and nine verifier unit tests pass. Keep the raw
      gate failure; do not claim a full style pass.
    - [x] Fixture/regression: retain the Chromium/Firefox typed-disabled-time
      failure (`querySelector('#')`), prove it in a canonical timepicker story,
      and guard absent active-option scrolling. The story fails before repair;
      all 14 focused timepicker/time-range stories pass afterward. Native editing,
      typed-value validity, disabled-row selection and focus behavior are preserved.
    - [x] Fixture: evaluate a separate demo-only single-validation-owner candidate
      with explicit native form association for reset/submit actions. All ten wide
      Chromium/Firefox cases pass: unchanged measured layout/dense dimensions,
      synchronization, native selection, reset, 14 GET submissions and 18 blocked
      submissions with no hidden-input warning. This test-only checkpoint preceded
      the approved adoption and full verification below.
    - [x] Decide closed-alternate form ownership: approved the demo-owned form
      boundary on 2026-12-13. Keep the dense input as sole form-validation owner;
      move the alternate outside and associate reset/submit buttons explicitly.
      Retain original hidden-input warnings and candidate evidence separately.
    - [x] Adopt the approved time-chooser form boundary without changing dense
      controls, layout tokens, shared runtime, native selection or tooltips.
    - [x] Fixture: verify the adopted boundary in both full seven-profile state
      matrices: all 70 cases pass (60 narrow), with zero hidden-input warnings,
      exact pre-repair geometry, native invalid focus/reset and readonly/disabled
      behavior, 98 GET receipts and 126 blocked invalid submissions. The unchanged
      base probe passes four additional cases; declarative verification passes.
      All 1,851 prior chooser/paint artifacts and 543 historical inputs retain
      their hashes; [results and limits](../packages/cem-components/docs/selection-chooser-form-boundary.md).
    - [x] Fixture: add independently observed chooser state/form checks using
      test-only variants. All 70 cases complete: 42 clean and 28 with the retained
      hidden-alternate validation finding, 98 real GET submissions and 126 blocked
      invalid submissions. Both routes cover readonly/disabled, malformed/empty/
      out-of-bounds drafts, required/pattern constraints and authored disabled
      choices. Input identity/selection, dense geometry and raw failures remain;
      [verification and limits](../packages/cem-components/docs/selection-chooser-state-verification.md).
    - [x] Extend the same prototype fixture to readonly/disabled time states,
      invalid drafts, custom/disabled options and native form constraints. Runtime
      build and declarative verification pass; 1,581 prior chooser/forced-label
      artifacts and 543 historical inputs retain their hashes. The form-ownership
      repair is verified above; broader equivalent-control acceptance remains
      open. Do not rerun this scope merely because its parent acceptance task
      is unfinished.
    - [x] Fixture: assess multiple-selection event capture and declarative
      write-back using isolated Chromium/Firefox chooser variants. Eight cases
      complete: four explicitly retained synchronization gaps, two default/reset
      semantics confirmations and two public-API controls. All 21 canonical select
      stories pass. The initial snapshot-target fixture errors remain retained.
    - [x] Assess multiple-selection synchronization through existing declarative
      contracts. Scalar event capture loses all but the first selected value;
      collection capture is absent; authored selected flags update reset defaults,
      not live selection. The public multi-value JavaScript API works locally.
      The shipped chooser is unchanged; [evidence and limits](../packages/cem-components/docs/selection-chooser-multiple-assessment.md).
    - [x] Choose shared typed multi-value contract design, approved 2026-12-13.
      The design task does not authorize implementation or a UI workaround.
    - [x] Design typed event capture and selection input, preserving scalar
      compatibility, exact native string/reference values, form/default/reset
      ownership, event batching, focus/range echoes, replay and lifecycle limits.
      The [contract](cem-typed-multi-value-contract.md) specifies eight acceptance
      fixture layers; adoption and implementation are tracked separately below.
    - [x] Adopt the opt-in public contract, approved 2026-12-13:
      typed `selected-values`, scalar conflict refusal, change-triggered input,
      explicit `value-request` replay and equal-selection echo preservation.
    - [x] Fixture MV-01/MV-02: implement the native UTF-16 string-reference
      constructor/receiver after the failing tests; verify exact strings,
      empty-vs-empty-string, wrappers/types, limits and cancellation. Native
      regression: 35/35 pass; Chromium worker/fallback transport: 2/2 pass,
      including saved native envelopes and recovery after refusal. Preserve the
      initial failures separately. No DOM/JSON document reconstruction, new WASM
      entry point or browser capture/write-back yet. All 2,042 prior chooser/paint
      and 543 historical hashes retained; dense originals and unrelated work
      unchanged. See [evidence and limits](../packages/cem-elements/docs/typed-multivalue-native-verification.md).
    - [x] Fixture MV-03: native UTF-16/WASM adapter, admitted native/choice-select
      capture, synchronous copying and ordered asynchronous publication. Native
      regressions: 53/53; Chromium capture/transport/scalar/batching stories: 15/15;
      runtime type check passes. Share the existing graph validator to retain the
      fixed WASM gate: markup 26,136,670 / runtime 24,842,989 bytes. Preserve the
      initial oversize build and fixture failures, all 2,070 prior evidence hashes
      and 543 historical hashes, native selection, dense originals and unrelated
      work. Full write-back/checkpoint acceptance remains separate; see
      [verification and limits](../packages/cem-elements/docs/typed-multivalue-capture-verification.md).
    - [x] Fixture MV-04: native typed write-back, semantic equality, explicit
      replay, atomic invalid/conflicting-input refusal, normalization and stale
      parent guards. Native tests 30/30; shared runtime browser stories 22/22;
      canonical select stories 22/22; runtime type check and declarative gate pass.
      CEM-ML 26,057,415 / CEM-QL 24,767,334 bytes retain fixed budgets. MV-04
      refused typed checkpoints pending MV-07. Preserve the fixture/build failures,
      2,109 prior evidence hashes and 543 historical hashes; dense originals,
      native selection, tooltips and unrelated work remain unchanged. See
      [verification and limits](../packages/cem-elements/docs/typed-selection-input-verification.md).
    - [x] Fixture MV-05: worker/fallback keyboard/Shift-range parent echoes,
      toggle, disabled skip and Ctrl/Cmd+A preserve range anchors, control identity,
      focus, scroll and native form entries. Canonical native-browser keyboard and
      pointer journey passes at normal and super-compact density. Chromium only;
      broader input/device acceptance remains separate. See the
      [verification record](../packages/cem-elements/docs/typed-selection-interaction-verification.md).
    - [x] Fixture MV-06: adopt guarded shared reset publication and retire older
      typed captures only on completed native reset. Worker/fallback cases cover
      local/paired cancellation, changed defaults, silent setters, restore callbacks,
      later edits and nested changes. Extended fixtures verify owner/form retirement,
      scope disposal, synthetic events, external native form association and scalar
      attribute reset bindings. Focused browser stories 57/57 (including canonical
      native-driver checks at normal/super-compact); type check and declarative
      gate pass. Preserve the three original failures, intermediate failures,
      2,168 prior evidence hashes and 543 historical hashes. No style/density,
      tooltip, native selection or dense-example changes. Chromium scope only;
      see [verification and limits](../packages/cem-elements/docs/typed-selection-reset-verification.md).
    - [x] Fixture MV-07 covers typed request presence, replay, native admission,
      old unbound controls and fresh-runtime resume. Eleven Chromium scenarios
      check retained edits, empty requests, replay, reset, pending work and stale
      ownership. All 54 native, seven focused checkpoint and 57 regression tests
      pass. Both WASM builds, runtime build, type check and declarative gate pass.
      Keep the pre-existing credential failure and prior raw evidence separate.
      See [verification and limits](../packages/cem-elements/docs/typed-selection-checkpoint-verification.md).
    - [x] Fixture MV-08 adds [paired multiple selection](../packages/cem-components/docs/selection-chooser-paired-verification.md)
      with a single named dense form participant. Both browsers pass all 56
      profiles for latest-selection convergence, peer replay, keyboard and pointer
      edits, disabled hits, focus, reset, spacing, themes and forced colors.
      All 168 GET receipts match. The 56 rapid lost-toggle observations and both
      strict failures remain separate. The approved rule keeps the latest complete
      selection. Original person/time declarations and dense geometry are unchanged.
    - [x] Map the [same-page selection alternatives](../packages/cem-components/docs/selection-row-alternatives.md).
      Before the pilot, 27 of 30 controls lacked an identified alternative. The Person
      radio presentation and two editable time inputs are candidates. The
      separate prototype supplies no route on the original pages.
      - [x] Fixture matches all four retained scopes. The 56 radio-label profiles,
        eight Light select checks and 80 time comparisons pass. Value edits
        leave the select commit status unchanged. Re-entering the current time
        has different native event behavior from choosing the same popup row.
    - [x] Approve a bounded normal-density Channel chooser pilot on the two
      fieldset pages. Preserve the original select and existing acceptance limits.
    - [x] Fixture verified [both Channel routes](../packages/cem-components/docs/fieldset-channel-pilot.md),
      native Email selection and undo, disabled retention, one submitted
      channel, reset, dismissal and focus. All 112 matrix and eight narrow
      text-spacing conditions passed. All 224 dense option dimensions and
      spacing conflicts persisted. Retain both incomplete Firefox runs.
    - [x] Approve the larger Reviewer chooser for Grouped rich choices only.
    - [x] Approve shared theme repair for unreadable option-group headings.
    - [x] Fixture verified group-heading contrast on select and autocomplete
      across themes, forced colors and narrow text spacing. The minimum was
      12.63:1 across the 68 profiles.
    - [x] Fixture verified [both Reviewer routes](../packages/cem-components/docs/reviewer-chooser-pilot.md),
      formatted labels, disabled options, keyboard and pointer commits,
      dismissal and focus return. All 112 original dense option dimensions
      and spacing conflicts persisted.
    - [ ] Investigate the separate 2.94:1 active autocomplete option in
      Firefox forced colors. Stop before changing the shared paint contract.
    - [ ] Decide whether to pilot larger choices for the Priority single
      listbox. Keep canonical findings and rapid lost-toggle failures open.
    - Completed target sizing and component-family reflow checks through menu
      navigation: [archived evidence](archive/todo-completed-mw10-2026-12-06.md).
    - [ ] Complete MW-10 text-spacing overrides, 200% text resize and 320px reflow
      across themes/densities.
      - [ ] Resolve field/choice native-editing acceptance after the MW-11
        physical-device confirmation. Preserve the failing center-tap assertion;
        stop for any shared caret or other production-policy decision. Also keep
        the link-repair batch's Light/compact, 320px Chromium coarse property-input
        failure separate from the original seven all-theme failures; geometry and
        keyboard passes do not resolve it.
      - Canonical dialog body/close spacing is implemented and verified; see
        [acceptance evidence](../packages/cem-components/docs/canonical-dialog-spacing-evaluation.md).
      - Fieldset/list/suggestions now pass both 1,008-condition matrices; demo
        table wrapping and measurement calibration are complete. See the
        [acceptance evidence](../packages/cem-components/docs/collection-spacing-pointer-evaluation.md).
      - Demo-owned fieldset/list/suggestions gaps now use shared wrapper/column
        classes; all 756 non-link candidates clear across 504 geometry conditions,
        and all 504 text-spacing conditions pass. See the
        [gap review and popup failure](../packages/cem-components/docs/collection-demo-gap-review.md)
        and [completed checklist](archive/todo-completed-audit-and-acceptance-2026-12-07.md).
      - Shared choice-select popup geometry is implemented; all 504 changed-page
        pointer and 504 text-spacing conditions pass. Canonical rows, tooltips
        and super-compact dimensions are preserved. See the
        [geometry acceptance](../packages/cem-components/docs/choice-select-popup-geometry.md).
      - Both choice-validation fixtures are repaired; the focused validation,
        payload-contract, select and geometry set passes 39/39. See the
        [fixture acceptance](../packages/cem-components/docs/choice-select-popup-geometry.md#validation-fixture-repair-2026-12-07).
      - [x] Diagnose pre-render capability error propagation and add the bounded
        early/late, initial/update, worker/fallback and retained-CSS probe. All 16
        Chromium/Firefox conditions reproduce missing diagnostics; early rejection
        becomes late resolution, and retained CSS masks the initial rejection.
        Invalid controls remain unrendered; 16 valid controls render normally.
        Preserve the original payload error, 12 unhandled-rejection observations,
        the red observability regression and first partial runner failure separately.
        See [diagnosis and evidence](../packages/cem-elements/docs/before-render-error-publication.md).
      - [x] Implement approved before-render settlement: current failures record
        `cem-element.before_render_failed` and resolve consistently before any commit.
        All 16 Chromium/Firefox conditions and 64 related stories pass, including
        current-attempt attribution, recovery with retained native draft/focus/selection,
        non-Error throws and superseded/disconnected/disposed work. Payload validation
        stays fail-closed; task batching and historical diagnostics are preserved.
        Earlier runtime, fixture and tooling failures remain separate from passing
        evidence. See [adoption](../packages/cem-elements/docs/before-render-error-publication.md#adopted-diagnostic-first-settlement-2026-12-11).
      - [x] Classify collection prose links separately from reference-link rows:
        672 sentence-link observations qualify for inline-text classification;
        1,344 utility-navigation observations remain demo-owned spacing work.
        These are repeated observations across both property and gallery pages,
        not unique controls. See the
        [collection/picker ownership review](../packages/cem-components/docs/collection-picker-target-ownership-review.md).
      - [x] Add a repeatable collection/picker ownership audit of retained matrices
        and a bounded current Light-theme geometry check; classify prose and utility
        links, canonical open rows and separate native-thumb coverage without
        changing raw outcomes or canonical dimensions. All 288 current closed
        geometry conditions pass; 2,344 super-compact native dimensions are unchanged.
        Both 1,008-condition historical inventories have exact membership; all 71
        audit inputs and the separate 183-file preservation gate verify unchanged
        evidence. No new all-theme/open-state interaction acceptance is claimed.
      - Datepicker/timepicker/slider now pass 1,008 pointer and 1,008 text-spacing
        conditions with the approved demo-owned slider width repair. See the
        [acceptance evidence](../packages/cem-components/docs/picker-spacing-pointer-evaluation.md).
      - Picker demo gaps are repaired: both 840-condition changed-page matrices
        pass and all 3,990 closed non-link candidates clear. All 9,520 compared
        super-compact control heights and 5,712 open-target heights are unchanged.
        See the [gap-review evidence](../packages/cem-components/docs/picker-demo-gap-review.md)
        and completed checklist in the archive.
      - [x] Classify picker link candidates: 840 sentence-link and 1,512 utility
        observations across six pages. Separate 560 canonical time-option rows
        from 504 trusted thumb hits; native tracks are not full-width hit targets.
        See the [ownership review](../packages/cem-components/docs/collection-picker-target-ownership-review.md).
      - [x] Repair the 2,856 collection/picker utility-link observations using
        existing demo-owned wrapping/gaps on twelve pages; retain link destinations,
        text/order and prose, then verify affected spacing and interaction checks.
        - [x] Add utility-link spacing assertions to both family pointer fixtures
          and audit repaired matrices against retained source/link identities,
          super-compact dimensions, canonical open rows and raw failures.
        - Both full matrices pass: 2,016 pointer and 2,016 text-spacing conditions,
          with 73,248 exact control restorations. All utility findings clear;
          16,408 closed and 6,104 open super-compact native target dimensions are
          unchanged. Retain 1,512 prose-link and 784 canonical row observations
          separately; 504 trusted thumb hits and raw failure evidence are preserved.
          See the [repair verification](../packages/cem-components/docs/collection-picker-utility-link-repair.md).
      - [ ] Retain 224 collection select-row and 560 time-option observations as
        canonical super-compact spacing findings. No target exception is established;
        review any equivalent route explicitly before closure, and stop for a
        decision before changing canonical row or density policy.
      - [ ] Verify native paired-thumb adjacency at close/coincident values and
        physical touch/pen dragging separately. Preserve the original hit failures,
        trusted-hit and keyboard evidence, native selection and super-compact sizes.
      - Nav/tabs/stepper/tree now pass 1,344 pointer and 1,344 text-spacing
        conditions, with 70,896 exact control restorations and 1,344 expanded
        states per matrix. Demo table wrapping and approved retained-label wrapping
        are verified; nested density and scroll-reachable measurement calibration
        preserve canonical floors. See the
        [acceptance evidence](../packages/cem-components/docs/navigation-spacing-pointer-evaluation.md).
      - Navigation property gaps are repaired: both 672-condition matrices pass
        and all 868 demo non-link candidates clear. All 5,152 closed-state and
        5,040 expanded-state native-control heights are unchanged under super-compact
        page profiles. See the
        [gap-review evidence](../packages/cem-components/docs/navigation-demo-gap-review.md).
      - [x] Classify the 3,584 canonical tabs/tree row and 2,520 navigation link
        candidates separately before any canonical sizing change; preserve
        supplemental tooltips and the explicit super-compact policy.
        - [x] Add a navigation ownership audit of retained evidence and current
          Light-theme geometry, preserving exact configurations, native dimensions,
          nested density boundaries and original failure files.
        - Classification: 336 sentence-link, 2,184 demo utility-link, 392 canonical
          vertical-tab and 3,192 canonical condensed-tree observations. All canonical
          candidates use an effective super-compact boundary; preserve nested policy.
          All 192 current Light geometry conditions pass; 2,144 native target
          dimensions are unchanged. Both retained 1,344-condition interaction
          inventories and 70,896 exact restorations are validated, not rerun.
          See the [ownership evidence](../packages/cem-components/docs/navigation-target-ownership-review.md).
      - [x] Repair the 2,184 navigation-family demo utility-link observations on
        eight property/gallery pages with existing shared wrapping/gaps. Preserve
        the 26 links' destinations, labels/order, explanatory prose and canonical
        dimensions; verify affected geometry and interactions in fresh reports.
        - [x] Add navigation utility-link spacing assertions and a preservation
          audit; verify all-theme geometry plus Light pointer/text-spacing
          interactions at both widths and pointer profiles, retaining raw evidence.
        - All 1,344 all-theme geometry, 192 Light native pointer and 192 Light
          text-spacing conditions pass. All utility findings clear; 15,008
          super-compact native target dimensions are unchanged in geometry and
          10,128 text-spacing control restorations match exactly. Preserve the
          336 prose and 3,584 canonical observations separately. This is not a
          new all-theme interaction run. See the
          [repair verification](../packages/cem-components/docs/navigation-utility-link-repair.md).
      - [ ] Retain 392 vertical-tab and 3,192 condensed-tree observations as open
        canonical target-spacing findings. CEM's explicit density policy explains
        their geometry but does not establish an external target exception. Keep
        keyboard evidence separate and stop before canonical sizing/policy changes
        or an equivalent-control/essential-presentation exception claim.
      - [x] Add text-spacing and pointer/open-state checks for accordion,
        expansion and dropdown property/gallery pages across themes, densities,
        widths and pointer profiles; preserve canonical sizing and tooltips.
        Fixture routes: disclosure toggle and retained native editing, independent
        accordion sections, dropdown/nested-menu dismissal and activation, open-state
        geometry, exact restoration and canonical density-floor verification.
        Calibrate restoration against live runtime anchor leases while retaining
        authored anchor names, priorities and other inline declarations.
        All 1,008 pointer conditions pass. Text spacing records 968 unique
        passes, one reproduced failure and 39 unreached conditions; the 42-case
        padding diagnostic is separate from unchanged-source acceptance.
      - [x] Resolve Firefox accordion-gallery inner-scrollport focus clipping:
        approved gallery-owned 2em body scroll padding passes all 168 pointer
        and 168 text-spacing conditions. All 5,376 control restorations pass;
        1,736 closed and 1,736 expanded super-compact target dimensions match
        the baseline. Combined six-page evidence now passes both 1,008-condition
        matrices. See the
        [disclosure evidence](../packages/cem-components/docs/disclosure-spacing-pointer-evaluation.md).
      - [x] Review and clear the 448 disclosure property-control spacing
        candidates using shared demo-owned gaps. Both 504-condition matrices
        pass with zero non-link candidates, 10,920 restorations and 672 expanded
        states. All 2,856 closed and 3,752 expanded super-compact control heights
        are unchanged. See the
        [gap review and link classification](../packages/cem-components/docs/disclosure-demo-gap-review.md).
      - [x] Repair the 1,176 disclosure utility-navigation and 504 related-list
        candidates with shared demo-owned wrapping/gaps. Both 1,008-condition
        matrices pass, with 25,368 text-spacing restorations and 1,176 expanded
        states per matrix.
        All 6,048 closed and 7,000 expanded super-compact native-control dimensions
        are unchanged. Keep the 336 sentence-embedded observations separately
        classified as inline-prose exception candidates, not conformance.
        See the [link-gap evidence](../packages/cem-components/docs/disclosure-link-gap-review.md).
      - [x] Add table, sort-header and paginator property/gallery text-spacing
        and pointer fixtures: passive native/projected table semantics, native
        sort cycles and aria-sort, pagination/page-size selection and restoration,
        changed-state geometry, density floors and separately classified spacing
        candidates across browsers, widths, themes, densities and pointer profiles.
        Add a script-free native-select calibration for Firefox emulated touch:
        compare tap-to-key selection with keyboard entry and native re-entry,
        retain the original assertion and stop for the coverage decision.
        All 1,008 text-spacing conditions pass with 24,864 restorations and
        1,344 changed states. Pointer/inspection records 924 passes, two Firefox
        native-select failures and 82 unreached conditions; independent geometry
        completes all 1,008 closed inventories. See the
        [table-family evidence](../packages/cem-components/docs/table-spacing-pointer-evaluation.md).
      - [x] Retain the raw Firefox emulated-touch native-select failure with
        separate passing keyboard evidence (user decision). Tap→Home/Enter
        retains 25; keyboard entry selects 10. No production workaround or
        replacement pointer route; physical native-picker acceptance remains open.
      - [x] Add demo-field/radio spacing assertions and a sort-direction radio
        round trip; rerun the three changed property-page matrices.
      - [x] Clear all 896 table-family demo-control candidates using shared demo
        gaps and column-layout direction options. All 504 text-spacing conditions
        pass with 11,424 restorations; pointer checks retain 462 passes, two raw
        Firefox failures and 40 unreached cases. Geometry completes 504 inventories.
        All 2,632 closed and 3,360 changed-state super-compact control heights
        are unchanged. See the
        [demo-gap evidence](../packages/cem-components/docs/table-demo-gap-review.md).
      - [x] Add a repeatable table-family ownership inventory and refresh Light
        geometry across both browsers, widths, densities and pointer profiles:
        all 144 conditions pass; 688 super-compact native dimensions are unchanged.
      - [x] Review 1,232 closed canonical sort-header/paginator candidates,
        84 changed-state gallery paginator observations and 2,856 closed links
        separately; classify utility/related links before proposing changes.
        Preserve raw Firefox native-select failure and separate keyboard evidence.
        Of these, 1,120 sort-header observations belong to authored demo rows;
        paginator action spacing remains a canonical finding. Links comprise
        1,344 Related-list and 1,512 utility-navigation observations. See the
        [ownership review](../packages/cem-components/docs/table-target-ownership-review.md).
      - [x] Add table-family link-gap and gallery column/RTL/peer-sort assertions
        to the existing pointer fixtures, retaining raw Firefox selection checks.
      - [x] Repair sort-header gallery header/data row composition using the
        established demo-owned two-column grid, and apply shared wrapping/gaps to
        all six table-family utility/Related link groups. Preserve link identities,
        RTL alignment, peer sorting and canonical heights; rerun affected matrices.
        All 3,976 targeted observations are cleared. Text spacing passes 1,008
        conditions with 24,864 restorations; pointer/inspection retains 924 passes,
        two raw Firefox failures and 82 unreached conditions. Geometry completes
        1,008 inventories; 4,816 closed and 5,978 changed-state super-compact
        control heights are unchanged. See the
        [demo layout evidence](../packages/cem-components/docs/table-demo-layout-repair.md).
      - [ ] Retain super-compact paginator action spacing as an unresolved
        canonical finding: 13.33px actions and 4px gaps. Changing canonical spacing
        requires a separate owner decision; no conformance exception is established.
      - [x] Add chip, app-bar and sheet property/gallery text-spacing and pointer
        fixtures: toggling, projected action activation, passive heading semantics,
        retained sheet editing/visibility and reset; measure changed states and
        classify spacing candidates without changing canonical sizing.
      - [x] Apply existing demo-table wrapping to the chip gallery attribute
        inventory and rerun its matrices plus the interrupted Chromium spacing batch.
        Both 1,008-condition matrices pass with 17,136 restorations; 268 pilot
        super-compact native dimensions are unchanged. See the
        [composition-family evidence](../packages/cem-components/docs/composition-spacing-pointer-evaluation.md).
      - [x] Add composition demo-spacing regression assertions and verify native
        reset/submit ownership through the sheet gallery action wrapper.
      - [x] Review 504 composition-family property-field candidates with shared
        demo gaps first; review 56 closed sheet-gallery form-action observations
        separately and classify 1,596 closed link observations. Preserve canonical
        sizing, tooltips and earlier native-input failures.
        Shared demo gaps clear 1,820 targeted observations across both passing
        1,008-condition matrices, with 17,136 restorations. All 3,752 closed and
        4,816 changed-state super-compact control heights are unchanged; only
        sheet form-action widths follow the new wrapping row. Keep the 336
        sentence-embedded chip references separately classified. See the
        [demo-gap evidence](../packages/cem-components/docs/composition-demo-gap-review.md).
      - [x] Add card, badge and alert property/gallery text-spacing and pointer
        fixtures: retained native card editing through busy state; projected
        content, tone and explicit urgency controls; passive gallery semantics;
        state geometry, density floors and separately classified spacing candidates.
        Both 1,008-condition matrices pass with 12,096 restorations and 1,680
        state observations per matrix. All 176 pilot super-compact native
        dimensions are unchanged. See the
        [content-family evidence](../packages/cem-components/docs/content-spacing-pointer-evaluation.md).
      - [x] Add content-family regression assertions for demo-control and grouped
        utility-link spacing in closed and changed states.
      - [x] Review 532 card/badge/alert demo property-control candidates with
        shared field gaps and tone-option layout; review 1,512 utility-link
        observations separately. Preserve tooltips, canonical sizing and the
        earlier raw native-input failures with separate keyboard evidence.
        Existing demo field, option-column and link-group classes clear all
        2,044 closed and 3,836 changed-state observations. Both 1,008-condition
        matrices pass with 12,096 exact restorations; all 2,464 closed and 5,320
        changed-state super-compact native widths/heights are unchanged. See the
        [content demo-gap review](../packages/cem-components/docs/content-demo-gap-review.md).
      - [x] Add progress/progress-spinner property/gallery text-spacing and
        pointer fixtures: mode and numeric editing, normalized range semantics,
        description linkage, reduced-motion graphics, passive gallery inspection
        and state geometry; inventory spacing separately from canonical sizing.
        Both 672-condition matrices pass with 6,888 exact restorations and
        1,344 state observations each. All 84 pilot super-compact native dimensions
        are unchanged. See the
        [progress-family evidence](../packages/cem-components/docs/progress-spacing-pointer-evaluation.md).
      - [x] Add progress-family spacing regression assertions for demo controls
        and grouped utility links in closed and changed states.
      - [x] Review 588 progress/spinner demo-control and 1,008 utility-link
        candidate observations with shared field gaps, mode-option layout and
        wrapping link groups first. Preserve canonical sizing, tooltips and raw
        native-input failures with separate keyboard evidence.
        Shared demo layout classes clear all 1,596 closed and 3,780 changed-state
        candidate observations. Both 672-condition matrices pass with 6,888
        exact restorations; all 1,176 closed and 3,528 changed-state super-compact
        native widths/heights are unchanged. See the
        [progress demo-gap review](../packages/cem-components/docs/progress-demo-gap-review.md).
      - [x] Add skeleton/recovery-status/toast property/gallery text-spacing and
        pointer fixtures: content selection, passive feedback semantics, native
        recovery disclosure and retained open state; inventory changed states.
        Both 1,008-condition matrices pass with 13,440 exact restorations and
        1,176 state observations each; all 248 pilot super-compact native dimensions
        are unchanged. See the
        [feedback-family evidence](../packages/cem-components/docs/feedback-spacing-pointer-evaluation.md).
      - [x] Add feedback-family spacing regression assertions for demo controls
        and grouped utility links in closed and changed states.
      - [x] Review 1,176 feedback-family demo-control and 1,512 utility-link
        observations with shared field gaps and recovery state/reason layouts;
        retain 336 sentence-embedded toast references separately. Preserve
        canonical sizing, tooltips and raw native-input failures with separate
        keyboard evidence.
        Shared demo layouts clear all 2,688 targeted closed and 3,892 changed-state
        observations; 336 inline toast references remain separately classified.
        Both 1,008-condition matrices pass with 13,440 restorations. All 3,472
        closed and 5,264 changed-state super-compact native dimensions are unchanged.
        Three Chromium load-interrupted batches pass on unchanged reruns. See the
        [feedback demo-gap review](../packages/cem-components/docs/feedback-demo-gap-review.md).
      - [x] Add stack/grid/divider property/gallery text-spacing and pointer
        fixtures: native gap/column and orientation/decorative/inset choices,
        passive layout/semantic checks, restoration and changed-state inventories.
        Both 1,008-condition matrices pass with 11,088 restorations and 1,848
        state observations each; all 144 pilot super-compact native dimensions
        are unchanged. See the
        [layout-family evidence](../packages/cem-components/docs/layout-spacing-pointer-evaluation.md).
      - [x] Capture console, request and DOM startup diagnostics without changing
        readiness assertions; verify failure capture and listener cleanup.
      - [x] Add layout-family spacing regression assertions for demo controls
        and grouped utility links in closed and changed states.
      - [x] Review 56 divider spacing-radio and 1,512 layout-family utility-link
        observations with shared demo option/link classes first; preserve canonical
        sizing, tooltips and raw native-input failures with separate keyboard evidence.
        Both 1,008-condition matrices pass with 11,088 restorations; all 1,568
        closed and 2,940 changed-state candidates clear. All 2,016 closed and
        5,600 changed-state super-compact native dimensions are unchanged. See the
        [layout demo-gap review](../packages/cem-components/docs/layout-demo-gap-review.md).
      - [x] Add a bounded localhost network diagnostic correlating browser
        requests/NetLog, Linux interface events and direct HTTP requests; preserve
        failures without retrying or changing network settings.
      - [x] Reproduce Chromium localhost network-change interruption without CEM:
        one module request fails during eth0 address/route replacement in WSL
        mirrored mode; all 359 direct HTTP checks pass. See the
        [diagnosis and limits](../packages/cem-components/docs/localhost-network-diagnosis.md).
      - [x] Add IPv6 loopback support and run a simultaneous three-minute
        comparison: IPv6 671/671 and IPv4 666/666 browser attempts pass.
      - [x] Add a bounded read-only Windows interface-metric sampler for
        synchronized host/Linux/browser diagnosis; capture 144 samples.
      - [x] Repeat IPv6/IPv4 during interface resets: both transports record six
        ERR_NETWORK_CHANGED requests across three failed loads. All 1,197 direct
        HTTP checks pass; IPv6 alone is not a mitigation on this host.
      - [x] Correlate Windows Wi-Fi 30↔35 metric changes with five Linux
        address/route replacement bursts; preserve the paired raw captures.
        See the [paired evidence](../packages/cem-components/docs/localhost-network-diagnosis.md#paired-capture-during-interface-resets).
      - [x] Repeat the paired network probe after the user-reported PC reboot:
        all 2,145 browser loads and 1,196 direct HTTP checks pass; no interface
        resets, and all 96 Windows samples retain metric 30. See the
        [post-reboot result](../packages/cem-components/docs/localhost-network-diagnosis.md#post-reboot-repeat).
        Resume component acceptance; permanent resolution is not established.
      - [ ] If network interruptions recur, decide host mitigation before
        changing network settings. Review a
        fixed Wi-Fi metric or WSL networking alternative and its routing impact;
        then rerun the same paired probe if approved. No host setting changes,
        automatic retries or longer readiness waits have been applied.
        Keep original interrupted reports and passing isolated runs separate
        from component interaction acceptance.
      - [x] Add the approved demo-owned Material icon specimen scroll region;
        preserve canonical glyphs and verify keyboard scrolling in Chromium.
      - [x] Add text/icon/avatar text-spacing and pointer fixtures. All 1,008
        pointer conditions and 924 spacing conditions pass (504 Chromium,
        420 Firefox), with 12,180 exact restorations; preserve
        the raw Chromium coarse-input label-restoration pilot failure separately.
      - [x] Add a focused icon-gallery diagnostic tracing focus/Tab order and
        scroll geometry in live and script-free DOM, with separate direct
        keyboard activation evidence; retain the original failed assertions.
      - [x] Diagnose Firefox Details-link focus at the document boundary with
        live/inert DOM and a minimal two-link control. Correct the fixture's
        traversal to Shift+Tab/Tab without weakening focus assertions; all 42
        wide Firefox icon-gallery conditions pass. Spacing total: 966 passes.
      - [x] Apply the approved demo-only focus-reveal opt-in to the Material
        icon specimen wrapper using the existing shared capability. All 168
        affected spacing and 168 pointer conditions pass. The complete family
        spacing matrix now passes 1,008 conditions with 12,936 exact restorations;
        all 504 target and 3,472 icon-root dimensions across 56 super-compact
        conditions match. Preserve raw failures and separate keyboard evidence.
        See the [final verification](../packages/cem-components/docs/icon-gallery-focus-diagnosis.md#approved-demo-opt-in-and-final-verification).
      - [x] Add closed/changed-state spacing regression assertions for the
        text/icon/avatar demo controls and grouped utility links.
      - [x] Review text/icon/avatar demo-owned field/radio gaps (616 closed
        candidate observations) and utility links (1,260), classifying links
        separately. Both 1,008-condition matrices pass; all 1,876 closed and
        5,320 changed-state candidates clear. All 2,296 closed and 8,680 changed
        super-compact control dimensions and 4,928 component-content dimensions
        match. Preserve the reproduced raw Chromium pilot editing failure and
        separate keyboard evidence. See the
        [demo-gap review](../packages/cem-components/docs/identity-demo-gap-review.md).
      - [x] Add surface/media-preview/data-view text-spacing and native-pointer
        fixtures; verify state precedence, preview modes, data errors, focus and
        restoration across themes/densities. All 1,008 spacing conditions pass
        with 16,128 exact restorations. Pointer collection completes 1,008 outcomes:
        966 pass and 42 Chromium coarse surface-gallery restorations fail.
        Preserve all raw failures and separate passing keyboard evidence; see the
        [preview-family report](../packages/cem-components/docs/preview-spacing-pointer-evaluation.md).
      - [x] Add a surface-gallery editing diagnostic with fresh live/script-free
        copies, selection/event traces and separate keyboard/mouse comparisons.
      - [x] Diagnose Chromium coarse surface-gallery restoration with focused and
        script-free evidence before deciding on shared caret recovery. Retain
        the intermittent media-preview pilot failure despite full-run passes.
        All 168 diagnostic cases are collected: Chromium has 30 restoration
        failures, including minimal native input copies, while Firefox passes
        all 84. Rapid second taps emit dblclick; 500ms before the return tap
        prevents the failure, while four post-return-delay cases still fail.
        No acceptance assertion, shared caret policy or sizing changes. See the
        [diagnosis](../packages/cem-components/docs/surface-editing-diagnosis.md).
      - [x] Add closed/changed-state spacing regression assertions for preview
        demo controls and grouped utility links.
      - [x] Review preview-family demo gaps and utility links: 952 closed
        field/checkbox/radio and 1,512 link candidate observations. Prefer
        demo-owned gaps; preserve projected-control ownership and canonical sizes.
        Clear all 952 non-link and 1,260 utility-link closed observations; retain
        252 sentence-link observations separately. All 1,008 spacing conditions
        pass with 16,128 exact restorations. Pointer outcomes remain 966 passes
        and the same 42 failures; raw traces and keyboard evidence stay separate.
        All 3,752 closed/16,016 changed-state super-compact control dimensions
        and 3,752 preview-root dimensions match. See the
        [demo-gap review](../packages/cem-components/docs/preview-demo-gap-review.md).
      - [x] Add tab/step/tree-item text-spacing and pointer fixtures covering
        passive payloads, native property edits and consuming-owner interactions;
        retain raw failures separately from keyboard evidence. Both 1,008-condition
        matrices pass; 18,816 control restorations are exact. A 336-condition
        gallery follow-up verifies selected-step/collapsed-tree spacing. The
        original disabled-header fixture timeout is retained separately from
        corrected native-coordinate checks. No production sizing/tooltip changes.
        See the [verification](../packages/cem-components/docs/payload-spacing-pointer-evaluation.md).
      - [x] Apply existing demo-owned field gaps and wrapping utility-link groups;
        add closed/changed-state spacing assertions and rerun both matrices,
        comparing super-compact dimensions against the retained baseline.
      - [x] Review tab/step/tree-item demo spacing and utility links. All 616
        property-field and 1,512 utility-link closed candidates clear; all 15,232
        changed-state candidates clear. Sentence references retain prose layout
        and have no recorded conflicts. Both 1,008-condition matrices pass with
        18,816 exact restorations. All 4,032 closed and 30,856 changed-state
        super-compact non-link dimensions match. Raw failures and independent
        keyboard evidence remain retained. See the
        [demo-gap review](../packages/cem-components/docs/payload-demo-gap-review.md).
      - [x] Add option, option-group and theme-switch text-spacing and pointer
        fixtures: passive choice metadata, consuming select activation, six theme
        selections, retained inputs, storage, dismissal and restoration. Pilots
        pass 72 pointer and 18 spacing conditions. See the
        [choice/theme verification](../packages/cem-components/docs/choice-theme-spacing-pointer-evaluation.md).
      - [x] Apply approved demo-owned focus reveal to the theme-switch retained-
        input gallery specimen. All 24 representative spacing conditions pass
        with 1,056 exact restorations; all 468 compared non-link dimensions match,
        including 156 super-compact controls. Canonical defaults and tooltips
        remain unchanged. See the [follow-up](../packages/cem-components/docs/theme-switch-followup.md).
      - [x] Add a retained-state diagnostic fixture for the checked-state mismatch,
        preserving the failing assertion and sampling nested selection propagation.
      - [x] Diagnose the theme-gallery probe's premature completion boundary:
        78/84 selections are still unselected/unchecked after concurrent waits,
        with or without the focus wrapper; ordered owner-to-child settlement
        reaches all 84 ready before assertion. Correct the pointer fixture using
        public lifecycle waits, preserving assertions, timeout and raw failures.
        Corrected verification passes all 24 cross-engine/pointer conditions,
        with all 336 selections ready before assertion. See the follow-up.
      - [x] Publish matrix reports atomically so an interrupted rewrite preserves
        the last complete snapshot; rerun in fresh directories with unchanged
        assertions/input timing and retain old failures separately.
      - [x] Rerun both choice/theme matrices after the approved focus repair and
        corrected pointer settlement. Both fresh 1,008-condition matrices pass,
        with 16,632 exact control restorations and 336 super-compact conditions
        each. All eight batches exit 0; cardinality confirms no missing or duplicate
        configurations. Original failures, interrupted files and recovered prefixes
        remain separate. See the
        [complete matrices](../packages/cem-components/docs/choice-theme-complete-matrices.md).
      - [x] Verify the extracted demo-link stylesheet remains in the package archive.
        The package file list/verifier include it and the package dry-run passes.
      - [x] Add choice/theme demo-gap regression assertions and run focused paired
        pointer/text-spacing checks across engines, widths and densities; compare
        super-compact dimensions and preserve open-menu raw intersections.
      - [x] Review option, option-group and theme-switch demo gaps and utility
        links: 280 closed field and 1,764 link candidates. Classify changed-state
        consuming-owner targets and menu/background intersections separately;
        preserve canonical sizing, supplemental tooltips and raw failure evidence.
        Both focused Light-theme matrices pass 144 conditions, with 2,376 exact
        restorations and 592 closed/12,400 changed-state super-compact control
        dimensions unchanged. All 40 field and 180 utility-link candidates in the
        matched subset clear; 72 sentence-link observations remain separate.
        Twelve top-layer menu observations pass all 72 item-center hit checks.
        See the [demo-gap review](../packages/cem-components/docs/choice-theme-demo-gap-review.md).
      - [x] Rerun both complete all-theme choice/theme matrices after the demo-gap
        repair. Both 1,008-condition matrices pass with 16,632 exact restorations;
        all 4,144 closed and 86,800 changed-state super-compact dimensions match.
        All 280 field and 1,260 utility-link closed candidates clear; 504 sentence-
        link observations remain separate. Raw open-menu/background intersections,
        earlier failures and independent keyboard evidence are retained. All eight
        batches exit 0 and cardinality checks confirm complete unique coverage.
        See the [complete repair matrices](../packages/cem-components/docs/choice-theme-gap-complete-matrices.md).
      - [x] Apply the existing demo-owned scrolling/focus-reveal policy to clipped
        icon-button link specimens; verify keyboard scrolling and preserved sizes.
        All 906 compared target dimensions match, including 302 super-compact;
        all 504 text-spacing conditions pass after the repair.
      - [x] Add action, icon-button and menu-item property-page text-spacing and
        pointer fixtures; verify editing, trusted activation, property changes,
        disabled rejection and restoration with separate keyboard evidence.
        Both matrices complete 504 unique conditions, including 168 super-compact
        each. Text spacing passes with 37,800 exact restorations. Pointer checks
        retain 483 passes and 21 Chromium/320px coarse-input icon-button restoration
        failures; earlier raw failures remain separate. See the
        [command-property verification](../packages/cem-components/docs/command-properties-spacing-pointer-evaluation.md).
      - [x] Review command-property demo gaps and utility links separately from
        canonical targets and composed specimens. All 728 closed and 13,006 changed-
        state candidates classify into five demo-owned groups: 392 closed icon-row/
        grid observations and 336 utility-link observations. No unknown or cross-
        owner pairs remain. The offline audit passes; this does not clear candidates
        or claim a new browser run. See the
        [ownership review](../packages/cem-components/docs/command-property-spacing-ownership-review.md).
      - [x] Diagnose a demo-owned separation minimum for the command icon rows:
        the shared group gap still fails super-compact spacing in both engines.
        A temporary 24px minimum clears all 504 geometry conditions; all 35,784
        compared non-utility target dimensions match, including 11,928 super-compact.
        Initial failures and interrupted interaction snapshots remain retained.
      - [x] Owner approved the demo-only 24px separation minimum on the three
        affected row/grid containers, preserving canonical target sizes. See the
        [gap diagnosis](../packages/cem-components/docs/command-property-gap-diagnosis.md).
      - [x] Diagnose four changed-state preview-height mismatches against the
        retained command-property baseline. All 12 calibrated settled comparisons
        match, including six super-compact; immediate samples show prior projections.
        Retain all four raw differences and both failed diagnostic calibrations.
        Native-input timing/acceptance remains unchanged.
      - [x] Apply the approved demo-only 24px minimum to the action icon row and
        icon-button alignment/RTL grids, plus shared utility-link wrapping. All 504
        geometry conditions pass with zero candidates and 35,784 unchanged target
        dimensions, including 11,928 super-compact. Focused spacing passes 72/72
        conditions with 5,400 exact restorations; pointer records 69 passes and
        three retained Chromium restoration failures. All 1,170 returned pointer
        changed states have clear spacing. Preserve the earlier 21 raw failures
        and four pre-settlement height differences. See the
        [gap repair](../packages/cem-components/docs/command-property-gap-repair.md).
      - [x] Add separate runtime-settled command-property geometry and rerun both
        complete all-theme interaction matrices without changing native input timing.
        Each matrix covers 504 unique conditions, including 168 super-compact.
        All 9,240 settled snapshots have clear spacing and pass restoration checks;
        8,489 immediate/settled differences remain separate. Text spacing passes
        with 37,800 exact restorations. Pointer records 484 passes and 20 retained
        Chromium narrow coarse-input label-restoration failures; all 8,216 returned
        changed states have clear spacing. Preserve 20 raw changed-state dimension
        differences, the earlier 21 failures and separate keyboard evidence.
        Repair the report string-limit failure with streaming array read/write;
        resumed runs retain saved conditions and the failed/interrupted evidence.
        See the [complete verification](../packages/cem-components/docs/command-property-settled-verification.md).
      - [x] Add menu property/gallery and LTR/RTL navigation text-spacing/pointer
        fixtures. Both matrices pass 672 unique conditions, including 224
        super-compact each. Keyboard checks restore 23,016 controls exactly;
        pointer checks retain 6,552 changed states and 3,528 passing popup bounds.
        Preserve the six initial observer-cleanup failures separately; the fixture
        now removes its listener from the retained element after menu dismissal.
        See the [menu verification](../packages/cem-components/docs/menu-spacing-pointer-evaluation.md).
      - [x] Review all 448 initial-state and 7,252 changed-state menu spacing
        candidates. Three demo groups own all initial candidates and 6,412 changed
        observations; 840 changed observations cross popup/background owners.
        A separate 16-condition Light/super-compact diagnostic records 128 states
        and 128 cross-layer directed edges; popup centers hit their controls and
        flagged background centers are covered. The offline audit matches owner
        identities across all 672 retained conditions and rejects unknown pairs.
        No candidate is filtered or marked repaired; raw/native/keyboard evidence
        remains intact. See the [ownership review](../packages/cem-components/docs/menu-spacing-ownership-review.md).
      - [x] Apply demo-owned menu spacing: wrap only the aria-label/class fields
        in the shared property-fields group, and use demo-link-group on the two
        utility-link paragraphs. Preserve links/bindings, field dimensions, canonical
        rows, supplemental tooltips and zero super-compact floors. Verify geometry
        and interaction restoration; retain popup/background observations separately.
        Both 672-condition matrices pass, with 23,016 exact restorations and
        141,288 unchanged native dimensions. All 448 initial and 6,412 changed
        demo candidates clear; 840 popup/background observations remain unchanged.
        See the [repair verification](../packages/cem-components/docs/menu-demo-gap-repair.md).
      - [x] Add source-editor property/gallery text-spacing and native pointer
        fixtures. The narrow Light pilot records 21/24 pointer passes and three
        Chromium coarse gallery editing failures. Keyboard records 18 passes,
        two Firefox restoration failures and four unrun conditions; passing
        conditions restore 570 controls exactly. Keep all raw failures and
        independent keyboard evidence. See the [evaluation](../packages/cem-components/docs/editor-spacing-pointer-evaluation.md).
      - [x] Investigate shared editor initialization with separate native
        DOM/geometry evidence. Firefox restores identical trailing-newline source
        but drops the initial placeholder BR, shrinking 132px to 128px with or
        without spacing overrides. A focus-free Range probe distinguishes the
        tested Chromium/Firefox terminal-LF behavior; isolated alternative
        initialization clears the height difference. That investigation changed
        no production code.
      - [x] Adopt the approved document-cached, focus-free terminal-LF probe in
        shared plaintext-editor initialization. All 120 LF/CRLF cases pass,
        including readonly/hidden initialization, exact source, native selection,
        undo/redo, height restoration and probe caching. Twelve existing stories
        pass. The legacy/current comparison preserves the original Firefox failure.
        See the [repair verification](../packages/cem-components/docs/editor-initialization-repair.md).
      - [x] Attempt both complete source-editor matrices after initialization.
        Pointer passes 336 unique conditions, including 112 super-compact and
        5,712 changed states. Keyboard passes 210 conditions with 6,594 exact
        restorations; two wide gallery caret failures leave 124 conditions unrun.
        Both complete narrow keyboard batches pass. Preserve all raw failures.
      - [x] Compare the wide Chromium/Firefox caret-return failure against the
        preceding initialization module. Both old and current variants return to
        selection [0, 0] instead of end 382 in HTML with nested CSS. This remains
        separate from the repaired initial-height difference.
      - [x] Diagnose native Tab/reverse-Tab caret restoration in the wide editor
        gallery. Four read-only traces show Tab enters another editor at 1280px
        and a non-editable preview at 320px, with no text-DOM mutations during
        either round trip. Eight no-runtime comparisons reproduce reset versus
        retention according to neighbor type. Preserve the failing assertion and
        all raw evidence. See the [diagnosis](../packages/cem-components/docs/editor-caret-traversal-diagnosis.md).
      - [x] Retain native selection semantics (approved): distinguish editable
        versus non-editable focus boundaries in the fixture; no shared caret memory.
      - [x] Add destination-aware selection ownership, unchanged DOM/value and
        native editing-after-return checks; retain exact caret preservation across
        non-editable boundaries and record editor-to-editor return positions.
      - [x] Finish source-editor keyboard acceptance under the approved native
        selection policy. All 336 conditions pass, including 112 super-compact and
        the 124 previously unrun conditions; 10,416 control restorations show zero
        differences. All 1,680 native round trips support editing after return:
        1,596 preserve the exact caret across non-editable boundaries; 84 transfer
        selection between editors. Earlier failed runs remain unchanged evidence.
        See the [verification](../packages/cem-components/docs/editor-native-selection-verification.md).
      - [x] Diagnose Chromium coarse source-editor-gallery native editing failure
        separately. Full-sequence live and script-free gallery traces reproduce
        focus moving while selection remains behind. Suppressing scripted reveal
        does not help. A small native scrolled two-editor reproduction fails exact
        replacement in 12 Chromium rapid-center/post-delay cases; 48 controls pass.
        Unscrolled simple/history cases pass 40/40; short gallery transitions pass
        72/72. Separate deliberate-tap full-gallery comparison passes 6/6; it does
        not replace acceptance. Preserve all 15 raw failures and earlier pilots.
        See the [diagnosis](../packages/cem-components/docs/editor-coarse-touch-diagnosis.md).
      - [x] Choose the coarse-touch follow-up: retain rapid-tap failures and add
        separately labelled deliberate-touch coverage; preserve native selection.
      - [x] Add an opt-in source-editor deliberate-touch fixture using 600ms before
        each tap, separately labelled reports and guarded output paths. Run all
        168 coarse-input conditions across both engines, widths, pages, themes and
        densities: 168 passed, including 56 super-compact; 2,856 changed states and
        2,268 taps. All 2,016 initial control/label dimension comparisons match;
        26 retained evidence files pass hash verification. Three raw control cases,
        mode/profile negative calibration and syntax/diff checks pass. Default
        acceptance timing, production behavior and native selection are unchanged.
        See [verification](../packages/cem-components/docs/editor-deliberate-touch-verification.md).
      - [ ] Keep Chromium rapid-tap selection failures open: 15 retained pointer
        failures and earlier pilot failures remain unresolved. Deliberate-touch
        coverage and independent keyboard passes do not close this browser issue;
        retain native selection pending browser/physical-touch follow-up.
      - [x] Review all source-editor demo spacing and utility links by owner.
        The offline audit checks 336 retained conditions and 5,712 changed states.
        Demo controls/navigation own 1,232 initial and 12,208 changed candidate
        targets; prose links account for the remaining 168 and 2,856. No source-
        editor surface is a candidate. Unknown owners and prose/utility merges
        fail negative calibration; no raw candidate is removed or marked repaired.
        See the [ownership review](../packages/cem-components/docs/editor-spacing-ownership-review.md).
      - [x] Apply demo-owned source-editor spacing: property-fields-host on the
        property declaration, a property-options wrapper for selection-direction,
        and demo-link-group on both utility paragraphs. Preserve bindings, native
        control dimensions/label hit areas, anchors, tooltips and super-compact
        floors. Paired audit covers 24,192 unchanged control/label dimensions; all
        336 initial and 5,277 completed changed-state pointer observations have no
        demo-control/utility candidates. Prose candidates remain 168/2,595.
        Pointer: 321 passed, 15 raw failures, 435 changed states unavailable.
        Separate keyboard: 336 passed, 10,416 restorations without differences,
        6,888 changed states and 1,680 native round trips. Negative calibration,
        syntax/diff checks and cached architecture gate pass. See the
        [repair evidence](../packages/cem-components/docs/editor-demo-spacing-repair.md).
      - [x] Add workspace property/gallery text-spacing and pointer fixtures:
        layout regions, projected native textarea editing/restoration, choices,
        labels, hidden state and preview action. Both 336-condition matrices finish
        (112 super-compact each). Keyboard: 336 passed, 10,080 changed states,
        5,712 control restorations without differences. Raw pointer: 257 passed,
        79 Chromium coarse-input failures; 8,521 changed states returned and 2,567
        unreturned after failures. Evidence audit, two negative calibrations,
        syntax/diff checks pass; 12 earlier editor reports remain hash-identical.
        Native selection, tooltips, demo markup and sizing are unchanged. See the
        [workspace evaluation](../packages/cem-components/docs/workspace-spacing-pointer-evaluation.md).
      - [x] Review workspace demo spacing and utility links by owner. All 1,302
        initial and 36,116 returned changed-state candidates are classified.
        Pair inventory separates 266/8,282 field-sibling pairs, 336/8,562 utility
        pairs, 504/12,843 prose pairs, 516 changed canonical popup-row pairs and
        1,078 changed popup/background pairs. All 79 raw failures remain failed;
        2,567 unreturned states remain unavailable. Hash, full matrix audit,
        three negative calibrations and syntax/diff checks pass. See the
        [ownership review](../packages/cem-components/docs/workspace-spacing-ownership-review.md).
      - [x] Apply demo-owned workspace spacing: property-fields-host on the
        property declaration and demo-link-group on both utility paragraphs;
        remove only dot separators. Both 336-condition matrices complete, with
        112 super-compact each. Pointer: 319 passed / 17 raw coarse-gallery
        failures; 10,663 changed states, 425 unreturned. Keyboard: 336 passed,
        10,080 changed states and 5,712 exact control restorations. Paired audit
        verifies 101,171 unchanged control/label dimension comparisons, no demo
        field-sibling or utility-link conflicts, and 53 unchanged evidence files.
        Prose/popup candidates and all 79 earlier failures remain recorded.
        Three negative calibrations, syntax/diff and cached architecture gate pass.
        See the [repair](../packages/cem-components/docs/workspace-demo-spacing-repair.md).
      - [x] Add a separately labelled workspace popup hit-testing fixture and
        review post-gap geometry. All 168 conditions pass (56 super-compact):
        1,512 popup states, 3,528 option centers, 9,270 popup-owned overlap samples,
        364 native overlap-point selections and 1,148 center selections. Escape
        and outside dismissal pass after every selection; editor identity/value
        remain unchanged. Every post-gap pair set is reproduced: 672 canonical
        proximity-only row pairs and 1,120 actual popup/background overlaps.
        In 1,179 matched pre/post-gap states, rows stay 516/516 and background
        pairs change 1,078/861. Preserve 333 states without a pre-gap counterpart.
        Audit, three negative calibrations, two output/fixture guards and syntax/
        diff checks pass; 101 earlier reports remain hash-identical. No canonical
        repair is indicated by this diagnostic. Keep row-spacing policy exceptions
        and native editing failures open. See the
        [hit-testing evidence](../packages/cem-components/docs/workspace-popup-hit-verification.md).
      - [x] Add separate workspace editing diagnostics. Live and script-free
        Chromium gallery sequences each fail 6/6 at the dark textarea; mouse,
        bounded before/after-every-tap and Firefox controls each pass 6/6. In 180
        primary native cases, Chromium scrolled-textarea and same-input return
        center/after-target-delay variants fail 24 cases; 156 pass, including all
        90 Firefox cases. Ctrl+A leaves collapsed reported selection and uncancelled
        insertion concatenates text. Post-dispatch capture repeats all 180 initial
        outcomes; initial traces remain intact. Audit verifies 122 prior reports.
        See the [diagnosis](../packages/cem-components/docs/workspace-coarse-touch-diagnosis.md).
      - [x] Choose workspace follow-up: preserve native selection and rapid-tap
        failures; add separately labelled deliberate-touch workspace coverage.
      - [x] Add the approved 600ms-before-tap workspace profile with guarded
        report paths and unchanged editing assertions. All 168 coarse conditions
        pass (56 super-compact), with 5,544 changed states and 3,612 native taps.
        Audit verifies 1,764 unchanged initial control/label dimension comparisons
        and 136 retained evidence files. Three raw controls, three output/mode
        guards, zero-delay negative calibration and syntax/diff checks pass.
        Keep all rapid-tap failures separate; no default delay or native-selection
        workaround was added. See the
        [deliberate-touch evidence](../packages/cem-components/docs/workspace-deliberate-touch-verification.md).
      - [ ] Keep workspace native rapid-tap failures open for browser/physical-
        device follow-up: retain the 37 property-field and 42 gallery baseline
        failures plus 17 post-gap coarse-gallery failures. The native reproduction
        identifies no precise internal Chromium mechanism. Preserve native
        selection; keyboard, popup and deliberate-touch passes do not close this
        issue. No shared caret-reset or default delay is authorized.
      - [x] Add playground-index text-spacing and pointer fixtures. Both complete
        matrices pass 168/168 conditions (56 super-compact each): 40,152 keyboard
        focus checks, 504 native navigations per matrix, and 20,160 restored
        control measurements. All 122 page compositions are registered. Repair
        the fixture server's premature success header and verify missing-resource
        404 handling. Audit passes with 55 retained evidence files, three final-
        helper conditions, three mode guards and duplicate/hash negative checks.
        Native selection, tooltips, sizing and default input timing are unchanged.
        See the [index verification](../packages/cem-components/docs/index-spacing-verification.md).
      - [x] Add index fragment/hit-test and bounded navigation diagnostics.
        All 168 matched configurations pass fragment review: 336 states, 11,340
        hit samples, no actual fragment overlap, 20,160 unchanged baseline targets
        and 125 retained evidence files. Keep the 168 real circle intersections
        as contextual inline-text cases; do not rewrite their raw flags. Wrong-hit,
        altered-header and overwrite calibrations are rejected. See the
        [review](../packages/cem-components/docs/index-link-spacing-review.md).
      - [x] Review navigation misses with native event and geometry capture.
        Of 26 diagnostic cases, 24 navigate and two Firefox visible-only cases
        miss. One detailed trace proves the header grows 0→147px between down/up,
        moving the same connected link 95→242px; click targets their common
        ancestor, uncancelled. Preserve all old misses and load failures separately.
      - [x] Choose demo-owned gallery-header stability (owner approval 2026-12-11).
        Shared runtime readiness and native input behavior remain unchanged.
      - [x] Investigate demo-owned startup visibility with delayed-header/control
        regressions. Reject the candidate: Chromium passes 16 delayed cases,
        84 geometry configurations and 12 navigation trials, but Firefox retains
        hidden content despite zero matches for the hiding selector. Positive
        reveal also fails. Audit preserves 161 evidence files; shipped CSS is
        unchanged. See the [investigation](../packages/cem-components/docs/index-header-stability-investigation.md).
      - [x] Approve rendering demo header structure with the page (2026-12-11).
      - [x] Render header structure with the page. Settled checks pass 168
        configurations, 20,160 unchanged content-target sizes and 336 unchanged
        Chromium header-control sizes; 24 native navigation trials, eight stories
        and six source/package previews pass. Preserve raw failures and the
        separate native-menu versus external-storage evidence. See the
        [composition verification](../packages/cem-components/docs/index-header-composition-verification.md).
      - [x] Approve investigation of canonical theme-switch inert popup payloads
        (2026-12-11). Preserve native selection, tooltips and density contracts.
      - [x] Add the blocked-dropdown inert-payload regression and adopt the
        canonical template payload. All 40 delayed cases, 168 settled
        configurations (336 states), ten theme-switch and 12 gallery/tooltip
        stories, and four source/package previews pass. Native selection survives
        late registration in worker/fallback modes; 20,160 baseline target sizes
        and 672 header-control measurements are unchanged. The eager-payload
        negative control fails as expected. Retain the 190px/53px raw failures
        and all 161 hashed evidence files; no runtime or density changes. See the
        [verification](../packages/cem-components/docs/theme-switch-inert-popup-verification.md).
      - [x] Review a demo-only three-row narrow-toolbar candidate: all 48 delayed
        cases pass (24 narrow, 16 super-compact), including text spacing and native
        activation. All 96 native control-size comparisons are unchanged. Current
        normal-density layout still reproduces the 64px shift; retain it and all
        161 historical evidence hashes. Shipped CSS was unchanged at this review
        checkpoint. See the [review](../packages/cem-components/docs/narrow-toolbar-layout-review.md).
      - [x] Approve the three-row demo toolbar below 40rem (2026-12-11).
      - [x] Adopt the reviewed three-row layout at max-width 40rem. Shipped-layout
        checks record 120 startup, 24 text-spacing and 24 narrow-boundary passes;
        168 settled configurations preserve 20,160 content-target sizes and 672
        header-control measurements. All 22 related stories and four source/
        package previews pass. Keep the two new wide-boundary failures separate.
        Firefox startup collection combines 30 saved passes from an exit-143
        process with 30 fresh continuation cases; no uninterrupted-run claim.
        Preserve native selection, tooltips, super-compact sizes and all 161
        historical hashes. See the [adoption report](../packages/cem-components/docs/narrow-toolbar-adoption.md).
      - [x] Approve the reviewed two-row header above 40rem (2026-12-11).
      - [x] Adopt the two-row wide layout above 40rem using existing CEM REM
        tokens. Final batches pass 108 conditions (48 delayed-resource, 24
        boundary-repeat, 24 text-spacing, 12 REM-scaling), 168 all-theme
        configurations, 22 stories and four source/package previews. Preserve
        20,160 content-target sizes, 672 header-control measurements and 216
        native comparisons; all 183 retained evidence hashes match. Keep two
        initial pre-render timeouts separate from passing repeats. Native
        selection, tooltips, super-compact sizing and the narrow layout are
        unchanged. See the [adoption report](../packages/cem-components/docs/wide-toolbar-adoption.md).
      - [x] Diagnose wide-header sizing with pending/settled REM and line boxes.
        Tokens, heading font and row width stay constant; initialized controls
        consume about 7.515rem of formerly available heading width, adding one
        line. Normal control height is correctly content-sized at 3.5rem and
        stays 3.5rem with a larger root. The response-only candidate passes 64
        cases (including 12 REM-scaling and four unchanged-narrow checks).
        Keep both raw negative controls and 161 historical hashes; no native
        selection, tooltip, component, density or shipped layout changes.
      - [x] Add a bounded storage-publication probe comparing current and pre-composition
        headers, method interception, same-page writes, cross-tab events and native input.
      - [x] Isolate Firefox external-storage publication: both header compositions
        reproduce the same failure. Firefox stores instance wrapper assignments as
        method-name strings and retains native methods; cross-tab/native-menu paths
        pass separately. Four integrated cases and two runtime-free engine probes
        isolate the cause; the original 30-second failure is retained unchanged.
        See [investigation and limits](../packages/cem-components/docs/firefox-storage-publication-investigation.md).
      - [x] Adopt approved guarded prototype interception for same-page storage
        publication with 28 focused Chromium/Firefox cases. Shared wrapper ownership,
        native error/coercion semantics, method-name key preservation, native session
        filtering, private isolation, deduplication and backing-method pins verified.
        Keep original and intermediate pin failures separate from passing evidence.
        See [adoption and validation limits](../packages/cem-components/docs/firefox-storage-publication-investigation.md#adopted-guarded-interception-2026-12-11).
      - [x] Repair the stale theme-choice checkpoint fixture: register production
        dropdown/menu declarations for the inert payload and open the menu before
        selecting Light/Presentation. All ten theme stories pass (28 worker/fallback
        scenarios), including the four storage stories and six shared popup stories.
        Preserve node identity, Unicode draft, focus/backward selection, subscription,
        no-replay and authority-refusal assertions. No runtime/UI changes or relaxed
        timeouts. Earlier zero-choice and intermediate closed-menu failures remain
        separate in `storage-adoption-validation` and `checkpoint-theme-fixture-01`.
        See [fixture repair evidence](../packages/cem-components/docs/firefox-storage-publication-investigation.md#checkpoint-theme-choice-fixture-repair-2026-12-11).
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

- [x] Diagnose the runtime inventory refusal in the Storybook
  `Widget Fresh Runtime Resume` and `Widget Fresh Runtime Refusals`
  cases. The historical `4c6c5328` collector included `resource-catalogs` but its
  30-entry manifest omitted it, causing `cem.runtime.inventory.incomplete` at
  retirement. Commit `258ef154` already repaired that mismatch; this widget entry
  remained stale after the action/list recovery closure. Verification 2026-12-11:
  both unchanged Chromium stories pass (10 scenarios), all 11 focused native
  tests pass, and the real-WASM catalog retirement regression passes. The 10
  original MW-06 logs and 183 historical header/input evidence files are preserved.
  No runtime/UI, assertion or deadline changes. See
  [diagnosis and limits](../packages/cem-elements/docs/widget-inventory-diagnosis.md).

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
