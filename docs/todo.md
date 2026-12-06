# Todo

This is the authoritative checklist for unfinished execution work. Product/module
sequencing lives in [roadmap.md](../roadmap.md); wishlist work lives in
[wishlist.md](wishlist.md).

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
The [command checklist](#resource-backed-command-verification) covers the remaining selection and validation cases.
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
The command checklist tracks the remaining reconciliation and status-access cases.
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
evidence for the retired checklist entries. Current execution is in the
[SSR follow-ups](#browser-and-cli-ssr-follow-ups).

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

Amsterdam presentation delivery is accepted and archived. Use the SSR follow-ups
for the current native work and the conditional diagnostic items on recurrence.

## Component web audit and runtime coupling

- [ ] Resolve findings from the [CEM component web audit](../packages/cem-components/docs/modern-web-guidance-audit.md):
  - [ ] **Owner priority: preserve declarative components and generic runtime APIs.**
        Final clarification 2026-11-15: JavaScript is allowed in `cem-elements`
        for generic browser/HTML APIs and reusable declarative capabilities;
        production JavaScript is prohibited in `cem-components`. The earlier
        zero-browser-JavaScript interpretation, including removal of the generic
        runtime, is superseded. Shared framework code must not branch on specific
        CEM component tags or conceal component-specific controllers.
    - [x] Audit each direct/composed capability for component-specific
          coupling. Remove any such dependency by expressing the component
          declaratively over generic native APIs. Generic interaction-pattern
          capabilities are allowed; their names alone do not establish a violation.
          Completed foundation checks and the 59-component inventory are in the
          [snapshot](archive/todo-snapshot-2026-11-23.md#studio-project-build-command);
          use the [coupling audit](cem-capability-coupling-audit.md) for reader status.
      - [x] Migrate `native-list` to the existing declaration-owned flat payload
            contract; retain legacy/native options and source identity.
            Recovery acceptance completed by the inventory repair below.
        - [x] Fixture: renamed vocabulary in worker/fallback paths, native selection,
              forged host headers, namespaces, nested/invalid items, missing/non-flat
              metadata refusal and reconnect retention.
        - [x] Verify list stories, declaration identity, checkpoint recovery and
              source/package delivery; update the coupling audit and commit/push.

          Checkpoint 2026-12-04: reader v2 and canonical metadata implemented;
          46 focused unit tests and all six canonical list stories pass. The new
          renamed-vocabulary browser fixture passes in worker/fallback paths.
          Runtime build/typecheck/package, component builds/package, declarative
          and state-matrix checks pass. Navigation/content delivery passes from
          source and isolated package archives. Changed runtime files have zero
          ESLint errors; full runtime lint has 26 errors outside changed files.
          The focused browser cohort is 10 passed / 1 failed: the unchanged nav
          fixture fails with `Missing button` before its list branch. All four
          retained action/list recovery cases fail at retirement with
          `cem.runtime.inventory.incomplete`; restoring the original reader,
          identity, declaration and recovery fixture reproduces all four failures
          (and the original navigation fixture failure). Recovery closure is not
          claimed. The full dependency build is also blocked: optimized markup
          WASM is 26,221,367 bytes, 6,967 over the existing 25 MiB gate.
        - [x] Repair the native inventory retirement failure and rerun the four
              retained action/list recovery cases with declaration metadata.
          - [x] Regression fixtures: require resource catalogs in the complete
                native manifest; count live catalogs as blocking, reject their
                omission/discard, and invalidate census revisions on catalog
                import/disposal before accepting retirement.

          Root cause: the linked collector already emitted `resource-catalogs`,
          but both required manifests omitted it. The catalog store also used
          an unversioned `RefCell`. Added the missing required registry to native
          and command-client manifests and switched to `NativeRegistry` for catalog
          ownership. Live catalogs remain non-discardable retirement blockers.

          Verification 2026-12-04: the new Rust case reproduced the original
          `inventory.incomplete` failure before the fix. Twenty focused native
          inventory/generation/admission tests now pass. All four retained
          action/list browser stories pass (14 worker/fallback scenarios),
          including two recovery cycles per positive path, retained controls,
          selection/focus/scroll/drafts and stale/coverage refusals. The real-WASM
          catalog retirement regression passes through
          `cem_ql:test:resource-catalog-retirement`; command-client validation
          accepts the fresh native census and rejects an omitted catalog entry.
          CEM-QL WASM build passes at 24,909,173 bytes. Fresh runtime build and
          package verification pass; changed TypeScript lint and fixture syntax
          checks pass. No deadline, inventory safety gate or size limit changed.
          The uncached project typecheck remains blocked by missing generated
          command exports/factory from the earlier failed markup-WASM package
          build. The broad owned-generation script passes its retirement and
          shared-module sections but fails its existing load-retry expectation;
          the catalog regression runs independently. Full-suite closure is not
          claimed; repair the separate fixture/build issues below.
        - [x] Repair the navigation fixture nested declaration setup and rerun
              `PresenceAndNativeState`; preserve the canonical nested owner.
          - [x] Fixture: register canonical disclosure dependencies with their
                shared Storybook owner; settle nested renders and verify
                native button identity, accessible naming, presence flags and
                declaration/instance diagnostics through reconnect for isolated
                worker/fallback parents.

          Verification 2026-12-04: `PresenceAndNativeState` reproduced `Missing
          button` before repair. It now registers canonical `cem-icon` and
          `cem-icon-button` through the shared Storybook owner and explicitly
          settles both nested renders after parent updates/reconnect. Canonical
          child tags keep their document-wide owner; only the renamed parent
          capability switches between isolated worker/fallback scopes. Accessible
          names update to the renamed label, native controls retain identity, and
          parent/child diagnostics remain empty. All 15 navigation/content and
          canonical navigation browser stories pass; changed-file ESLint passes.
          Production declarations/runtime, styles and timing budgets are unchanged.
        - [x] Restore markup-WASM size compliance without raising the gate, then
              rerun dependency-complete delivery checks.
          - [x] Fixture: verify two-pass optimization preserves imports/exports,
                function results, memory and globals, and keeps oversized-output
                refusal atomic; regenerate and verify every package export.

          Verification 2026-12-04: default browser/Node markup WASM now uses
          exactly two pinned `-Oz` pipelines and is byte-identical at 26,202,237
          bytes, 12,163 below the unchanged 25 MiB limit. All 185 exports and 36
          imports remain intact; the raw/optimized behavior comparison matches
          capability/protocol metadata, queries, templates, static HTML and
          highlighting. Seven optimizer tests, 36 package runtime tests and the
          complete XSLT parser contracts pass. The dependency-complete
          `@epa-wg/cem-ml:verify:consumer` gate passes build/test/verify/package
          and a clean install, including public factory initialization/retirement,
          schema assets, command declarations and integrity records. CLI build,
          all six CLI inventory tests, uncached `cem-elements:typecheck`, fresh
          runtime build and package verification pass. Missing generated exports
          are restored. Changed build/verification files pass ESLint.
          Optimization took about 13.8 minutes; convergence exceeded the existing
          30-minute deadline, so the build keeps a fixed two-pipeline count and
          that deadline. Headroom remains small; no features, schemas, exports,
          Cargo release settings or size/timeout limits were relaxed.
        - [x] Refresh the native export-admission audit to recognize guarded
              delegates without weakening entry coverage.
          - [x] Fixture: accept immediate guarded private delegates and reject
                missing/delayed guards, computed arguments, extra wrapper work,
                indirect/shadowed/async delegation and conditional guards. Cover
                cleanup let-else refusal and explicitly imported admission paths.

          Verification 2026-12-04: the recursive CEM-ML/CEM-QL export audit now
          checks both capture finishers through their private `finish_capture`
          helper, cleanup permits retained by let-else, and resource-catalog
          guards using the explicitly imported native admission module. No
          export exceptions or production behavior changed. All eight admission
          tests, seven inventory tests and six memory tests pass; changed-file
          rustfmt and diff checks pass. The separate owned-generation retry
          fixture remains next.
        - [x] Isolate the module-load retry case in `owned-generation-wasm.mjs`
              from previously shared compiled-module state.
          - [x] Fixture: run default-load failure/retry with a fresh module
                cache; assert failed-owner retirement, successful replacement,
                shared-code reuse and distinct live memories.

          Verification 2026-12-04: the retry fixture now runs in a fresh Node
          process; changing only the factory URL cannot reset its shared code
          dependency. It asserts the current `cem.runtime.code.load` failure,
          no fetch or memory revival for the retired owner, exactly one retry
          by a fresh owner, and cached code with distinct memories afterward.
          The full owned-generation WASM script passes with `--expose-gc`,
          including disposal/collection, cancellation, stale ownership, legacy
          independence and hard-pressure retirement. All four code-asset tests,
          24 uncached `cem_ql:test:native-generation` tests and changed-file
          ESLint pass. Production code and generated WASM are unchanged.
      - [x] Migrate shared choice-options and time-input to declaration-owned
            retained-payload contracts.
        - [x] Fixtures: renamed and namespaced item/group vocabularies, native
              option fallback, malformed/mixed payloads, original child identity,
              source-loaded worker/fallback controls and recovery.

        Verification 2026-12-04: choice-select/editable-choice now consume the
        shared flat/grouped retained-name classifier; time-input requires a flat
        contract. Canonical select/autocomplete/timepicker, standalone form demo
        and anonymous recovery declarations retain their original metadata.
        Native option value fallback, explicit custom identities, disabled
        inheritance, rich children/keys, selection, native owners and time bounds
        remain intact; mixed vocabularies (including group children) are refused.
        Behavior identities are choice-select v4, editable-choice v2 and
        time-input v2. Missing/nonmatching contracts cannot fall back to component
        tags. Passive SSR readiness remains outside this metadata profile.
        All 38 focused unit tests and 62 browser stories pass: 17 reader/control
        stories, 40 canonical component/metadata stories, four form/choice
        recovery stories, and the five-sample source-loaded form demo. Uncached
        typecheck, fresh runtime build/package verification, component
        declarative/state-matrix/bundle/package checks and focused ESLint pass. No
        component JavaScript, styles, theme tokens or timing budgets changed.
      - [x] Migrate tab-panels to a declaration-owned flat payload contract.
        - [x] Fixtures: renamed/namespaced items, strict grammar diagnostics,
              original panel children, worker/fallback keyboard and reconnect
              behavior, and fresh-runtime widget recovery.

        Verification 2026-12-04: tab-panels v2 consumes a required flat
        declaration-owned vocabulary. Canonical tabs declare implicit and explicit
        XHTML item names; renamed/namespaced names are classified without changing
        original panel children/keys. Direct-item grammar, nonempty trimmed
        identities/labels, duplicate refusal and at least one enabled item remain
        enforced. Widget checkpoint/recovery fixtures retain source metadata.
        All 26 focused unit tests, 13 canonical/navigation browser stories and
        three widget checkpoint/fresh-runtime recovery stories pass, including
        renamed-item worker/fallback lifecycle checks. Uncached typecheck, fresh
        runtime build, runtime/component package verification and component
        declarative/state-matrix/bundle checks pass. Focused lint has no errors;
        one existing non-null assertion warning remains. Component styling,
        theme tokens, focus/selection policies and timing budgets are unchanged.
        Passive SSR readiness remains outside the payload-metadata profile.
      - [x] Migrate workflow-panels to a declaration-owned flat payload contract.
        - [x] Fixtures: renamed/namespaced steps, strict grammar, original panel
              children, workflow presence flags, linear/optional/editable rules,
              worker/fallback focus and reconnect behavior; preserve unsupported
              workflow checkpoint refusal.

        Verification 2026-12-04: workflow-panels v2 requires declaration-owned
        flat metadata and classifies original retained steps by semantic name.
        Canonical stepper declares implicit/explicit-XHTML item aliases. Strict
        direct-item grammar, unique trimmed values/labels, original children/keys
        and completed/editable/optional/invalid/disabled presence flags remain
        intact; all-disabled payloads remain valid. All 27 focused unit tests,
        12 canonical/navigation stories and the worker/fallback checkpoint-refusal
        story pass. Renamed steps retain focus, edits and events across reconnect;
        canonical stories cover linear, optional, invalid and editable rules.
        Workflow has no semantic checkpoint adapter: capture still refuses and
        retains the original panel draft. Uncached typecheck, fresh runtime build,
        both package verifiers, component declarative/state-matrix/bundle checks
        and focused ESLint pass. Styling, theme tokens, progression policy and
        timing budgets are unchanged; passive SSR readiness remains excluded.
      - [x] Tree reader fixtures: recursive renamed/namespaced items, parent and
            sibling metadata, stable IDs, strict diagnostics, presence flags,
            worker/fallback lifecycle and fresh-runtime widget recovery.
      - [x] Replace the component-tag payload reader in tree-view with an explicit
            generic retained-payload contract; preserve grammar diagnostics,
            original source identity, native options, hierarchy and recovery.

        Verification 2026-12-04: tree-view v2 requires recursive declaration
        metadata. Canonical tree owns implicit/explicit-XHTML item aliases;
        recursive semantic-name classification replaces the last component-tag
        reader branch. Parent links, sibling positions/counts, traversal order,
        stable per-value IDs, original source nodes/keys and presence flags remain
        intact. Malformed descendants and duplicate values still refuse the
        whole tree. All 27 focused unit tests, 18 canonical/navigation browser
        stories and three widget checkpoint/fresh-runtime recovery stories pass.
        Renamed items exercise worker/fallback focus, selection and reconnects;
        recovery fixtures retain original declaration headers. Uncached
        typecheck, fresh runtime build, both package verifiers, component
        declarative/state-matrix/bundle checks and focused ESLint pass. Styles,
        theme tokens, keyboard/selection policy and timing budgets are unchanged.
        Passive SSR readiness remains excluded. All six reader migrations are
        individually accepted; combined delivery closure is recorded below.
      - [x] Run a combined six-reader unit/browser/recovery regression pass,
            including supported resume and unsupported workflow refusal.
      - [x] Fixture: add a focused retained-reader delivery mode that runs all
            migrated reader groups against source and isolated package archives,
            including canonical bundle loading, in Chromium and Firefox.
      - [x] Verify source, isolated-package and bundle delivery in Chromium and
            Firefox, then reconcile the complete capability-coupling audit before
            closing the parent audit item.

        Combined closure 2026-12-04: 84 unit tests, 97 browser stories and 12
        selected recovery stories pass uncached, including supported resume and
        unsupported workflow refusal. The new `--retained-readers-only` playground
        mode passes source, isolated package archives and canonical bundle checks
        in Chromium 148.0.7778.96 and Firefox 150.0.2. Focused script ESLint passes.
        The audit table now matches all 25 capability registry entries, including
        generic `native-sort-action`; no component-tag payload predicates remain
        in the six readers. Logs: `dist/reports/retained-reader-closure-2026-12-04/`.
        The established four-worker browser setting is retained; no assertions or
        deadlines were weakened. Workflow recovery and annotated passive SSR remain
        unsupported. This closes the capability inventory audit, not whole-stack
        or physical assistive-technology acceptance; MW-08 through MW-11 remain.

        Historical audit checkpoint 2026-11-16: all 24 capability boundaries are reviewed in
        the [audit report](cem-capability-coupling-audit.md). Seventeen use generic
        native/part contracts; seven still depend on component payload tags in
        six readers. Choice-control DOM lookup now uses owned parts/native radio
        inputs, and declaration CSS owns row-height tokens. Deferred radio focus
        awaits actual owned item renders and is fenced by the original connection,
        control and focus destination. The capability identity is now v3. The
        form demo and custom validation fixtures use the generic control part.
        All 27 focused browser stories (including the five-sample form demo),
        27 identity/form-source unit tests and four choice/form recovery stories
        pass. Runtime build/typecheck/lint/package and component declarative,
        state/style/catalog/playground/bundle/package checks pass; warnings remain.
        The focused delivery gate passes source, isolated package archives and
        bundle checks in Chromium 148.0.7778.96 and Firefox 150.0.2. Inherited
        themes, forced-color row geometry and actual Tab focus entry pass.
        No component JS, token defaults, timeout or worker-budget changes were
        introduced. Payload migrations remain open; this is not whole-stack
        coupling closure or a resolution of the earlier full-suite stalls.

  - [x] Recheck the component Storybook stalls in fresh bounded file groups
        and an instrumented aggregate run. On 2026-12-03, all eight groups
        finished and covered all 59 files. The initial groups reported 413
        passes and three theme-switch assertion failures. The aggregate trace
        also recorded all 59 file finishes and no increase in cgroup OOM
        counters. It reported the same three failures and a source-editor
        bulk-insertion timeout. The two dismissal stories now use trusted
        browser input. The projection story checks the popover and dialog
        named by the authored command targets. All nine theme-switch stories
        passed the isolated rerun. The compact menu story now scopes trusted
        clicks to each sample and waits for the popup's nested controls before
        checking their geometry. Its final eight-file group passed 56/56.
        The four-worker comparison (`VITEST_MAX_WORKERS=4`) traced at most
        four active files and passed 416/416 before that final fixture change.
        The 30-second story deadline stayed fixed. All aggregate probes
        finished. One seven-file probe also reported a focus assertion in
        `cem-menu`'s `Empty Submenus` story, which passed in the initial
        grouped and four-worker runs. The per-file progress and verbose logs
        are in `dist/reports/component-story-groups-2026-12-03`.
  - [x] Profile the source editor's `Native Bulk Publication` under
        aggregate Storybook load. On 2026-12-03, Chromium 148 filled the fresh
        and already-fragmented 994-line buffer in 13.82s and 17.54s with
        seven active browser files. The story hit its unchanged 30-second
        deadline. From trusted `beforeinput` to the first trusted `input`,
        the browser edit took 12.70s and 16.11s. From that first `input` to
        host publication took 1.5ms and 3.1ms. Each fill produced 1,987 native
        input events and one host publication. Fragment classification took
        0.92s and 1.10s across the bursts. The first fill updated the slice
        in 0.2ms. The identical refill left the slice value intact. At four
        active files the two fills took 11.99s and 13.58s, with 3.2ms and
        1.7ms from first input to publication, and the story passed in
        26.76s. The large paste story passed at both concurrency levels.
        Four workers passed 416/416. Seven workers finished all 59 files
        with 414/416, including the bulk timeout and the recurring
        `Empty Submenus` focus assertion. The per-file logs and temporary
        instrumentation patch are in
        `dist/reports/component-bulk-publication-2026-12-03`.
  - [x] Stabilize `Native Bulk Publication` at the unchanged 30-second
        deadline with seven active Storybook files. On 2026-12-03, the
        994-line fresh fill and 16-line replacement passed in 17.07s in
        one story, including publication counts, focus, caret retention
        through status renders, and native undo/redo. The unchanged
        994-line paste story passed in 3.33s. All 416 stories passed across
        59 files. The trace confirmed seven active files for both editor
        stories and is in `dist/reports/component-bulk-stable-2026-12-03`.
        The repeated large refill can still be profiled with the previous
        instrumentation patch on commit `479dd2c7`.
  - [x] Diagnose the intermittent `cem-menu` `Empty Submenus` focus
        assertion under seven-worker Storybook load. A direction change after
        blur reproduced the focus steal. The composite briefly yielded
        focus to the document body, then a pending keyboard-entry request
        refocused it during menu synchronization. Losing focus now clears
        that request. The story checks both the empty and all-disabled
        branches. After blur and resynchronization, focus stays on the body
        and the native popup stays open. From inside the submenu, trusted
        Escape closes it and restores focus to the associated trigger.
        On 2026-12-03 all 416 Chromium stories passed across 59 files at the
        unchanged 30-second deadline. The trace confirmed seven active files
        when this story ran. All five related surface-reference and menu-task
        cases passed separately. Logs are in
        `dist/reports/component-empty-submenus-2026-12-03`.
  - [ ] On recurrence of the silent between-file stall, capture the last
        running browser file and its worker state. The November run stopped
        after 116 passes, including all six menu stories. The historical
        cause remains unknown, and the shell wall-clock discontinuity still
        has no established link to it. The two-theme action contrast fixture
        passed 51 checks after its trusted-hover locator correction.

  - [x] MW-05 define the [native table and sort-header composition](../packages/cem-components/docs/native-table-design.md)
        and migration. A caption names the table and native headers own
        cell associations. The application retains focus and record identity
        and announces the localized result after committing rows and sort
        direction. The markup probe passed in Chromium and Firefox.
    - [x] Migrate the passive Asset Browser table and matching workflow
          fixture to `cem-table native` with an authored caption and scoped
          column and row headers. The gallery covers one-line dense rows,
          Hebrew RTL with wrapping file names at 320px, and forced colors.
          Chromium and Firefox verified the header associations and layouts
          from source and isolated package archives. The focused workflow and
          table-related Storybook cohort passed 26 stories.
    - [x] Implement the native sort binding and stable record-to-render-node
          mapping. The inspector and sortable gallery use native header
          buttons. Direct and patch checks retain rows, edited inputs, focus
          and selection, and reject a stale sort patch. Chromium and Firefox
          adopted the CLI-rendered table and exercised the native sort
          cycle. Legacy sort-header compatibility passes.
    - [x] Align adjacent text during stateful SSR hydration. Validate merged
          SSR text before restoring per-fragment patch identities. Chromium
          and Firefox adopted the indented sortable template with the same
          rows, edited input, focus and selection. The browser check verifies
          native keyboard dispatch and that the latest sort request wins.
          The patch check verifies that refusal leaves retained text intact.
    - [x] Verify spoken table context, sort direction and completed results
          with NVDA in Edge and Firefox. Both announced the column and row
          context and the ascending, descending and source-order results.
          [Windows speech evidence](../packages/cem-components/docs/native-table-design.md#windows-nvda-verification)
    - [ ] Repeat the spoken table check with JAWS and VoiceOver when those
          hosts are available.
  - [x] MW-06: use a single scrollable row for horizontal tabs and conditional
        panel entry stops. Manual activation, stable IDs and retained payloads
        stay intact. [Tabs contract](../packages/cem-components/docs/tabs-contract.md)
    - [x] Verify narrow LTR/RTL layouts, local scroll reveal, empty and
          static-first panels, direct control entry, reverse tabbing and
          retained edits with trusted keyboard input. All eight tabs stories
          passed in Chromium and Firefox. Chromium forced colors and the
          non-form widget checkpoint story also passed.
  - [x] MW-07: forward native editing attributes and accessible names on
        `cem-field`, `cem-text-field`, and `cem-textarea`. Explicit labels
        target stable native control IDs. [Field contract](../packages/cem-components/docs/field-controls-contract.md)
    - [x] Verify the three declarations with trusted keyboard and pointer input
          in Chromium and Firefox. The fixture covers label focus, name
          precedence and removal, editing hints, one value per field in an
          external form, native reset, blocked invalid submissions, custom
          validity, and Enter inserting a textarea newline.
  - [x] MW-08: reconcile tooltip naming/description deduplication and native hint
        behavior; verify equal-name hints, unnamed triggers, existing author ARIA,
        nested menus, Escape, hover persistence, touch and cleanup.
    - [x] Preserve author descriptions in the shared native-surface controller;
          release only controller-owned tooltip ID claims when authors add or
          replace ARIA, and observe `aria-description` updates.
    - [x] Fixture: cover initial/empty author ARIA, live description replacement,
          authored tooltip references, and disconnect/rebinding cleanup.
    - [x] Retain supplemental/manual tooltips without synthesizing trigger names
          or adopting native hint/touch behavior (user decision 2026-12-04).
    - [x] Add bounded equal-name deduplication, preserving author ARIA and
          descriptions whose names cannot be determined safely.
    - [x] Fixture: cover naming precedence, whitespace, live text/reference edits,
          unknown names, unnamed triggers and cleanup.
    - [x] Fixture: verify supplemental tooltip hover/focus, Escape ordering,
          touch and cleanup inside nested production menus in Chromium/Firefox.
    - [x] Fixture: add naming/nested-menu gallery examples and a reusable
          `--tooltips-only` source/isolated-package/bundle delivery check.
    - [x] Decide concurrent-tooltip Escape priority: an unrelated hovered hint
          previously consumed Escape before the hint on a focused nested-menu control.
          User decision 2026-12-04: dismiss the focused control's tooltip first.
          Preserve menu openness until its own Escape.
          Reproduce by hovering the author-description naming example, focusing
          File, pressing ArrowDown/ArrowRight, then Escape without moving the
          pointer.
    - [x] Fixture: verify focused-tooltip-first Escape with an unrelated hovered
          tooltip, then remaining-hint dismissal and native submenu dismissal.

      Earlier partial acceptance 2026-12-04: author-description precedence is fixed;
      `native-surface` identity advances to v7. Two new component stories cover
      live external-trigger edits and initial/empty author attributes. The two
      failing pre-fix checks now pass within 32 tooltip/native-surface/dialog
      browser stories; 20 declaration unit tests and one surface checkpoint
      story pass. Fresh runtime build/package, focused ESLint, declarative
      architecture and the updated 41-requirement state matrix pass. Chromium
      148.0.7778.96 surface delivery passes source, isolated archives, bundle and
      forced colors. Logs: `dist/reports/tooltip-author-descriptions-2026-12-04/`.
      Hint feature probes pass in Chromium 148.0.7778.96 and Firefox 150.0.2;
      native `interestForElement` is absent in that Firefox build. The subsequent
      [contract decisions](../packages/cem-components/docs/tooltip-contract.md#mw-08-interaction-decisions)
      retain supplemental/manual behavior and add bounded equal-name deduplication
      without synthesizing a trigger name. The focused-control-first Escape rule
      was accepted in the continuation. Styles and theme tokens are unchanged.

      Completion acceptance 2026-12-04: bounded equal-name deduplication and
      focused-control-first Escape are implemented in the shared runtime;
      `native-surface` identity is v8. Ten tooltip stories cover naming precedence,
      live edits, uncertain/unnamed triggers, author ownership, nested menus and
      concurrent hints. All 51 selected tooltip/menu/surface/dialog/theme-switch
      stories, 20 declaration unit tests and one surface checkpoint story pass.
      Fresh runtime/package/playground builds, focused ESLint, declarative
      architecture and the 41-requirement state matrix pass. The delivery fixture
      waits for all gallery demos and fonts before native pointer/focus checks;
      selected-demo readiness alone allowed sibling rendering to disturb input.
      Chromium 148.0.7778.96 and Firefox 150.0.2 pass source and isolated-package
      tooltip interaction checks, canonical galleries and bundle delivery.
      Styles, theme tokens and native touch activation remain unchanged. Physical
      assistive-technology and WebKit acceptance remain in MW-11.
      Logs: `dist/reports/tooltip-dedup-2026-12-04/`.
  - [x] MW-09: evaluate native details/heading, switch and progress alternatives
        against existing public APIs; document decisions before changing owners.
    - [x] Evaluate current public APIs, shared state/retention owners and native
          alternatives in the [MW-09 assessment](../packages/cem-components/docs/native-control-evaluation.md).
    - [x] Fixture: probe native disclosure activation/events, switch support and
          progress normalization in Chromium/Firefox; record compatibility findings.
          Both browsers lack the native switch property; invalid native progress
          values disagree on determinate mode, so spinner normalization must stay.
    - [x] Owner decision 2026-12-04: adopt staged native heading/progress
          migrations while retaining disclosure and switch behavior.
          A migration needs retained header/SVG identity, updated semantic-owner
          contracts and worker/fallback, focus, theme and forced-color acceptance.

    - [x] Fixture: prove dynamic native heading output and generic structural-wrapper
          retagging retain descendants, focus, edits and native ownership; cover
          direct/patch publication, worker/fallback and replacement refusals.
    - [x] Migrate native expansion headings, activation/checkpoint guards and
          normalized native spinner progress semantics; preserve SVG/theme owners.
    - [x] Fixture: verify native roles/ranges, live heading changes, normalized
          invalid values, retained identities, delivery and forced colors.

      Earlier evaluation evidence 2026-12-04: 25 stories in six component/runtime files
      pass. Native probes ran in Chromium 148.0.7778.96 and Firefox 150.0.2.
      Probe syntax/lint and documentation diff checks pass. Production declarations,
      runtime and theme tokens are unchanged. Reports:
      `dist/reports/native-control-evaluation-2026-12-04/`.
      WebKit/physical touch/AT and theme-density reflow remain MW-10/MW-11 work.

      Migration acceptance 2026-12-04: native h1–h6 expansion headings retain
      header/summary/panel identity and focus across live level changes. A generic
      structural-container retag path preserves child edits, produced owners and
      stylesheet installations in native/fallback DOM moves. Render-engine 1.8.0
      fences changed source-site identities; disclosure behavior identity is v2.
      Spinner semantics now use one normalized native `progress[part=progress]`;
      visual root/SVG, theme tokens, reduced motion and forced colors are retained.
      One Rust library regression, 42 unit tests, 52 browser stories and four
      retained action/disclosure checkpoint stories pass; the final 12-story
      renderer rerun also passes. Runtime/package/playground builds, both focused
      forced-color gates, declarative architecture and all 41 state requirements
      pass. Focused ESLint has zero errors (43 pre-existing non-null warnings).
      Chromium 148.0.7778.96 and Firefox 150.0.2 pass `--native-controls-only`
      source/isolated-package interaction checks, galleries and canonical bundle.
      Logs: `dist/reports/native-control-migration-2026-12-04/`.
      Physical AT, WebKit and the broader reflow/target matrix remain MW-10/MW-11.
  - [ ] MW-10: measure coarse-pointer targets, spacing exceptions, text spacing,
        200% text resize and 320px reflow across themes/densities; preserve the
        explicitly content-sized super-compact profile and canonical token owners.
    - [x] Add and run a reproducible MW-10 target geometry/spacing probe on the
      canonical bundle and action/icon-button/menu-item galleries across themes,
      densities and emulated fine/coarse pointers; document limits and decisions.
      [Evaluation and decision](../packages/cem-components/docs/target-spacing-evaluation.md):
      preserve canonical super-compact policy; small owned native targets rely on
      composition spacing, while stacked super-compact sort headers produce
      spacing-conflict candidates. Native labels are included in measurements.
      Chromium/Firefox completed 420 conditions and 16,968 target observations;
      canonical pointer-gated floors and stable inventories verified. Evidence:
      `dist/reports/target-spacing-final-2026-12-04/`.
    - [x] Adopt existing canonical floors for owned labels, fields and chip actions;
      user approved the recommended repair while preserving super-compact sizing.
    - [x] Apply the floors and add colocated density/override regression plays and
      browser checks for adjacent controls, native label activation and glyph size.
      Rerun the target-spacing matrix and retain the sort-header composition follow-up.
      All 47 affected browser plays, 144 floor configurations, source/package
      checkables, build and lint pass (0 errors; existing warnings). The repeated
      420-condition matrix reduces normal/compact small boxes from 19 to 11 per
      fixture group; all 5,656 super-compact dimensions stay unchanged. Evidence:
      `dist/reports/target-floor-repair-2026-12-04/`.
    - [x] Review the bundle's stacked sort-header composition and remaining
      projected/native demo targets; use canonical composition/spacing or an
      explicit density boundary without changing super-compact token policy.
      - [x] Repair the compatibility sample's authored two-column rows; add
        bundle layout/activation regression checks and inventory the remaining
        projected targets with measured spacing clearance across the matrix.
        All 420 Chromium/Firefox conditions now have zero rectangular spacing
        conflict candidates. The 11 projected/inline observations retain positive
        clearance; all 5,656 super-compact heights are unchanged (only sort-header
        widths redistribute into columns). Source/package disclosure-data checks
        and the targeted playground build pass. Evidence:
        `dist/reports/target-composition-2026-12-04/`.
    - [ ] Complete MW-10 text-spacing overrides, 200% text resize and 320px reflow
      across themes/densities.
      - [x] Add a reproducible rendered reflow/text-stress probe, distinguish shell,
        demo and scroll-region findings, and record verified failures and decisions.
      - [x] Repair long diagnostic identifiers clipped in shared demo descriptions
        and status at 320px; rerun the theme/density matrix after the wrapping fix.
      - [x] Repair the offline demo-document fixture’s missing SSR adoption blob
        dependency and rerun the existing demo stories.
      - [x] Calibrate the measurement helper against deliberate page overflow,
        clipped text, local scrolling and a clean control fixture.
        [Evaluation](../packages/cem-components/docs/text-reflow-evaluation.md):
        1,680 Chromium/Firefox conditions, six themes (Native in both system
        schemes), three densities and fine/coarse pointers. All captured fonts
        doubled as intended; shared demo prose clipping is repaired. Super-compact
        control sizing and canonical density tokens are unchanged.
      - [x] Diagnose and fix the 28 normal-density icon-button 200% text conditions
        with 28–30px document overflow. Anonymous text flex items in cem-icon's
        content row overflowed their element boxes; wrap rows with inherited
        alignment, preserving column layout and all density/glyph tokens.
        - [x] Add enlarged icon-content regression coverage and text-range overflow
          measurements; verify the full icon-button matrix and unchanged
          super-compact baseline control dimensions. All 336 repeated conditions
          have zero page overflow and non-source clipping; all 28 super-compact
          baseline comparisons match. All 29 icon/icon-button stories and targeted
          package/playground builds pass. See the 2026-12-05 evaluation follow-up.
      - [x] Compare successfully loaded and unavailable icon fonts at 320px.
        - [x] Add a loaded-provider font mode to the rendered probe; verify actual
          loaded faces and glyph shaping across the theme/density/pointer matrix.
        All 336 loaded-font conditions pass in Chromium/Firefox: both required
        faces load, 60,816 Material glyph observations and 336 Font Awesome
        observations pass rendering checks, with no document overflow or
        non-source clipping. All 28 super-compact baseline comparisons match;
        no production styling or fallback policy changed. Final assertions pass
        24 additional conditions; visual icon samples match in both browsers.
        See the loaded-font follow-up in the text/reflow evaluation.
      - [x] Verify native browser window resize, page zoom and text-only zoom
        across the sampled galleries, themes and densities.
        - [x] Add an isolated native-window/zoom probe, calibrate browser shortcuts
          against pixel and text measurements, and run the sampled galleries
          across themes/densities without altering super-compact policy.
          [Native evaluation](../packages/cem-components/docs/native-zoom-evaluation.md):
          1,680 native conditions (630 Chromium page/window, 630 Firefox page/window,
          420 Firefox text-only) have no document overflow. All 105 super-compact
          reset comparisons match; the zero floor remains intact. Source scrollers,
          the action comparison matrix and top-layer menu candidates are documented.
          One Chromium startup timeout did not recur on the remaining-fixture rerun;
          no runtime or component change was made.
      - [x] Add enlarged-text keyboard/editing probe coverage using existing bundle and gallery examples.
        [Interaction evaluation](../packages/cem-components/docs/enlarged-interaction-evaluation.md)
        records native Enter/Space, local Tab traversal, edits surviving blur/render,
        and nested-menu arrow/Escape checks: 413/420 conditions pass, with seven
        Chromium compact/400% menu failures. Both Firefox modes pass; all 84
        super-compact reset comparisons match. Partial native focus scrolling is
        recorded separately. Component and density tokens are unchanged.
      - [x] Add a shared-popup regression for CSS-anchor fallback to native popover defaults, repeated fitting and author-style restoration.
      - [x] Diagnose and repair offscreen nested-menu focus at enlarged page zoom.
        Shared pixel placement now disables inherited anchor-area/try variables
        and reapplies margin/opposing-inset normalization after anchor release.
        All 105 menu conditions pass, including the seven former failures; 525
        focus observations are fully visible and 21 super-compact resets match.
        Ten geometry stories pass. The initial 40-story selection had 39 passes
        and one baseline lifecycle failure (repaired below); package lint has 26 errors in unchanged
        files, while changed-file lint passes (one existing warning).
      - [x] Add native-surface regressions for detached reconnection and reentrant startup registration.
      - [x] Repair the native-surface constructor/disconnect ordering failure in
        `Nested Native Exit Before Ancestor Disposal`. Startup reconciliation now
        runs after resource initialization and controller registration. Detached
        startup releases its registration; reentrant startup resolves the current
        controller. All 42 shared surface/menu stories pass, including two new
        regressions; build and changed-file lint pass. No sizing/CSS changes.
      - [x] Update the slotted tooltip fixture to assert exclusive author ARIA while retaining hover/focus, Escape, disabled and cleanup checks.
      - [x] Reconcile `Slotted Interest And Description` with the accepted exclusive
        authored-description contract. Exact author ARIA is checked before/open/
        disabled/disconnect while supplemental hover/focus, persistence and Escape
        remain exercised. All 46 shared surface/menu/tooltip stories pass; focused
        lint has zero errors (12 existing warnings). No runtime or sizing changes.
      - [x] Add and run family-batch enlarged-text probes for field/text-field/textarea, checkbox/radio/switch/select/autocomplete, dialog/dialog-shell and tooltip property pages and galleries.
        [Family evaluation](../packages/cem-components/docs/enlarged-family-evaluation.md)
        covers 22 pages and 2,310 unique conditions: 2,205 interaction passes and
        105 autocomplete property-page overflow failures. Seven property pages
        overflow horizontally in all 735 associated conditions. All 770 zero-floor
        checks and 462 distinct super-compact resets pass; 210 tooltip conditions
        preserve supplemental descriptions/dismissal and viewport fit. Firefox
        400% zoom has 13 partial focus observations; full visibility remains open.
        Component/runtime/CSS/theme sources are unchanged.
      - [x] Add an opt-in native document-reflow assertion and verify the seven overflowing property playgrounds plus the other audited family pages.
      - [x] Repair property-playground horizontal overflow in checkbox/radio/switch,
        autocomplete, dialog/dialog-shell and tooltip; unblock autocomplete editing
        and rerun the affected enlarged-text conditions without changing density floors
        or supplemental-tooltip policy. Shared demo declaration wrappers now use
        `min-inline-size: 0`, containing canonical-source intrinsic widths while
        retaining local source scrolling. All 960 conditions pass: 735 across the
        seven repaired pages/all themes and 225 Light-theme neighboring-page cases,
        with zero document overflow. All 105 autocomplete editor heights match the
        original measurements; 320 zero-floor checks and 192 distinct super-compact
        resets pass. See the [repair evidence](../packages/cem-components/docs/enlarged-family-evaluation.md#property-playground-overflow-repair).
      - [x] Add delayed native-focus diagnostics and reproduce the Firefox partial-visibility cases before selecting a repair.
      - [x] Require full focused-control containment and verify the accepted page-owned clearance across browsers, themes and densities.
      - [x] Review partial Firefox 400% focus observations (13 in the initial audit;
        two in the repair checks), especially the radio-gallery control with only
        1.43 CSS pixels visible, before closing focus-visibility acceptance.
        Accepted page-owned clearance: shared demos/action gallery use `2em`,
        standalone bundle `4em`; no component, density or tooltip-policy changes.
        All 1,020 interaction conditions pass with 3,240 fully contained focus
        observations, 340 super-compact zero-floor checks and 204 reset configurations.
        All 378 baseline field/radio dimensions remain identical. See the
        [focus-clearance evidence](../packages/cem-components/docs/firefox-focus-evaluation.md).
      - [x] Add native keyboard scrolling and all-cell forward/reverse Tab checks for the action-gallery matrix.
      - [x] Review the action-gallery “Intent and bend” matrix clipping candidates
        at 320px in both browsers/all densities, including local-scroll access.
        Added a named keyboard scroll region and local inline clearance, preserving
        the semantic table, supplemental tooltips and canonical component sizing.
        All 105 conditions pass: 3,255 fully visible focus observations (3,045
        matrix-local), 42 native horizontal-scroll checks, 35 super-compact zero
        floors and 21 resets. Raw geometric candidates are retained; local keyboard
        access is verified. See the
        [matrix evidence](../packages/cem-components/docs/action-matrix-evaluation.md).
      - [x] Load the missing cem-action declaration in both suggestions fixtures and verify native Reset activation.
      - [x] Add enlarged-text native editing, selection and popup checks for fieldset, list and suggestions property pages/galleries.
        All 630 conditions pass across six themes/three densities and native browser
        page/text zoom: 2,415 fully visible focus observations, 315 contained popups,
        zero document overflow/non-source clipping candidates, 210 super-compact
        zero-floor checks and 126 reset configurations. Native list navigation stays
        within the document; readiness now accepts non-button native controls.
        Supplemental tooltips and canonical sizing remain unchanged. See the
        [batch evidence](../packages/cem-components/docs/enlarged-next-family-evaluation.md).
      - [x] Connect calendar/time surfaces to shared geometry and add constrained-surface focus/scroll regression fixtures.
      - [x] Add native enlarged-text date/time editing, calendar draft/Apply, time choices and single/paired range checks for all six property/gallery fixtures.
        All 630 native conditions pass: 2,940 fully visible focus observations,
        420 contained picker surfaces, zero document overflow/non-source clipping,
        210 super-compact zero-floor checks and 126 reset configurations. Shared
        geometry preserves inherited calendar width/time height caps; native
        calendar focus scrolls into view. All 69 focused regression stories pass,
        including lifecycle, supplemental tooltips and super-compact sizing.
        Build and declarative verification pass. See the
        [date/time/range evidence](../packages/cem-components/docs/enlarged-date-time-range-evaluation.md).
      - [x] Add constrained-scroll keyboard-focus regression stories for stepper and tree.
      - [x] Add native enlarged-text nav disclosure/link, tabs/stepper panel retention and tree navigation checks for all eight property/gallery fixtures.
        Shared tree/workflow focus now permits native scrolling. Demo text inputs
        fit their columns; page-owned clearance is 4em for wrapped disclosures.
        Build/declarative verification and 50 component stories pass; corrected
        Chromium pilots pass 36 conditions and targeted Firefox disclosure,
        stepper and tree pilots each pass six. Supplemental tooltips and canonical
        density sizing are preserved. See the
        [navigation evidence](../packages/cem-components/docs/enlarged-navigation-evaluation.md).
      - [x] Implement the accepted scrollable horizontal step row and add narrow LTR/RTL, inherited sizing and forced-color regression coverage.
        Shared local reveal preserves density tokens and supplemental tooltips;
        all 51 focused stories and eight forced-color checks pass.
      - [x] Add horizontal tabs/stepper local-access checks and complete the
        eight-page 840-condition native enlarged-text matrix.
        Chromium/Firefox page zoom pass 336 conditions each; Firefox text-only
        resize passes 168. All 9,030 focus checks, 1,260 horizontal focus checks
        and 98 overflowing-row wheel checks pass, including 280 super-compact
        conditions. Build and declarative verification pass. See the
        [final navigation evidence](../packages/cem-components/docs/enlarged-navigation-evaluation.md#scroll-row-implementation-and-final-matrix).
      - [x] Add native enlarged-text accordion, expansion and dropdown interaction probes for all six property/gallery pages.
        Probes cover native disclosure, independent sections, retained edits,
        local body/group visibility, menu dismissal and popup containment.
      - [x] Add a short-pane retained-editor regression and implement the accepted
        minimum-body/outer-scroll fallback for accordion fill overflow.
        Body minima follow inherited text, control padding and focus clearance;
        header target floors remain canonical, including super-compact zero.
        The outer scrollport owns focus clearance for nested Firefox editors.
        All 25 focused stories, eight forced-color checks and declarative
        verification pass. See the
        [disclosure evidence](../packages/cem-components/docs/enlarged-disclosure-evaluation.md).
      - [x] Complete the six-page 630-condition disclosure/dropdown matrix with
        local body/group containment checks after the accordion repair.
        Chromium/Firefox page zoom pass 252 conditions each; Firefox text-only
        resize passes 126. All 4,032 focus observations, 630 editor containment
        checks and 210 popup checks pass, including 210 super-compact conditions.
      - [x] Add repeated native rapid-menu checks across themes, densities, LTR/RTL and forced colors.
      - [x] Add a rapid nested-menu regression and repair intermittent focus loss
        after rapid nested-dropdown ArrowDown/ArrowRight gestures.
        The empty-menu fallback lost tabindex before its delayed item received
        focus, canceling pending entry. Shared synchronization now transfers focus
        first; explicit blur/outside focus still cancel entry. The uninterrupted
        dropdown story is restored. All 48 focused stories, 460 native rapid
        cycles across 92 configurations, both-browser LTR/RTL menu checks,
        runtime build and declarative verification pass. Supplemental tooltips
        and all 32 super-compact configurations are preserved. See the
        [rapid-menu evidence](../packages/cem-components/docs/rapid-menu-focus-evaluation.md).
      - [x] Add enlarged-text table, sort-header and paginator property/gallery probes;
        verify native table semantics, keyboard sorting and pagination across
        themes and densities. All 630 accepted native conditions, 2,415 focus
        checks, 210 table checks, 26 focused stories and declarative verification
        pass. Passive-gallery readiness and native select keyboard sequencing
        were corrected in the probes; no component behavior or sizing changed.
        All 210 super-compact conditions retain zero floors. See the
        [table evidence](../packages/cem-components/docs/enlarged-table-evaluation.md).
      - [x] Add enlarged-text chip, app-bar and sheet property/gallery probes;
        verify toggle activation, projected actions and retained sheet editing
        across themes and densities. All 630 native conditions, 2,520 focus
        observations, 210 app-bar layout checks, 23 focused stories and
        declarative verification pass. The chip gallery's final-control Tab
        round trip now starts backward to stay within page content. No component
        repair was needed; supplemental tooltips and super-compact sizing remain
        unchanged. See the
        [chip/layout evidence](../packages/cem-components/docs/enlarged-chip-layout-evaluation.md).
      - [x] Add enlarged-text card, badge and alert property/gallery probes;
        verify retained card edits, passive content, tone and urgency semantics
        across themes and densities. All 630 native conditions, 2,520 focus
        observations, 210 card-editor checks, 2,205 passive-text observations,
        26 focused stories and declarative verification pass. No component
        repair was needed; supplemental tooltips and super-compact sizing remain
        unchanged. See the
        [card/feedback evidence](../packages/cem-components/docs/enlarged-card-feedback-evaluation.md).
      - [x] Add enlarged-text progress and progress-spinner property/gallery probes;
        verify native progress semantics, numeric edits, range normalization and
        reduced-motion spinner containment across themes and densities. All 420
        accepted conditions, 1,470 focus checks, 2,415 progress observations,
        22 focused stories, eight forced-color configurations and declarative
        verification pass. Supplemental tooltips and super-compact sizing remain
        unchanged. See the
        [progress evidence](../packages/cem-components/docs/enlarged-progress-evaluation.md).
      - [x] Add a narrow-flex progress regression and make the canonical host
        full-width (user-selected); preserve consumer width overrides and complete
        the deferred linear-gallery matrix. The regression reproduced a 0px host
        before the repair and now verifies full width and an 80px consumer override
        across all densities. Firefox native empty/invalid-value behavior is
        recorded separately from the spinner's deliberate normalization.
      - [x] Add enlarged-text skeleton, recovery-status and toast property/gallery
        probes; verify inert placeholders, polite status content and native
        disclosure across themes and densities. All 630 native conditions,
        1,680 focus checks, 1,890 passive-text observations, 1,050 feedback-semantics
        observations, 23 focused stories and declarative verification pass.
        No component repair was needed; supplemental tooltips and super-compact
        sizing remain unchanged. See the
        [feedback evidence](../packages/cem-components/docs/enlarged-feedback-evaluation.md).
      - [x] Add enlarged-text stack, grid and divider property/gallery probes.
        Stack/divider pass all 420 native conditions, 1,365 focus checks, 945
        layout observations and 1,890 divider observations. All 24 focused stories
        and declarative verification pass. Supplemental tooltips and
        super-compact sizing remain unchanged. See the
        [layout evidence](../packages/cem-components/docs/enlarged-layout-evaluation.md).
      - [x] Add a narrow four-column grid regression for emergency text wrapping,
        preserving column count, density floors and consumer wrapping overrides.
        The regression fails before the repair and passes in LTR/RTL across all
        three densities after canonical `overflow-wrap: anywhere` is applied.
      - [x] Adopt canonical emergency wrapping and complete both grid pages across
        themes/densities. All 210 native conditions, 735 focus checks, 1,680 grid
        observations, eight forced-color configurations, 15 focused grid/tooltip
        stories and declarative verification pass. Explicit columns, supplemental
        tooltips and super-compact sizing are preserved. See the layout evidence.
      - [x] Add enlarged-text text, icon and avatar property/gallery probes.
        All 630 native conditions, 3,255 focus checks, 13,020 content/name
        observations, 210 font checks, eight forced-color configurations and
        28 focused stories pass, together with declarative verification. Repair
        icon-gallery flex section minimum sizing; preserve canonical components,
        supplemental tooltips and super-compact sizing. See the
        [identity evidence](../packages/cem-components/docs/enlarged-identity-evaluation.md).
      - [x] Add enlarged-text surface, media-preview and data-view probes.
        All 630 accepted native conditions, 2,520 control focus checks, 15,750
        preview/state observations, 525 scroll-region checks, 105 live-frame
        button checks, 31 focused stories and declarative verification pass.
        Correct the probe for Firefox's native frame-document reverse-Tab stop;
        final gallery reruns replace the earlier probe failures. No component
        repair is needed; supplemental tooltips and super-compact sizing remain
        unchanged. See the
        [preview evidence](../packages/cem-components/docs/enlarged-preview-evaluation.md).
      - [x] Add enlarged-text tab, step and tree-item property/gallery probes.
        All 630 final native conditions, 8,295 focus checks, 7,245 passive payload
        observations, 1,575 owner observations, 1,050 header-scroll checks,
        eight forced-color configurations, 25 focused stories and declarative
        verification pass. Repair tree-item gallery documentation-table wrapping;
        verify Optional status remains keyboard-reachable in scrollable step
        headers. Preserve supplemental tooltips and super-compact sizing. See the
        [payload evidence](../packages/cem-components/docs/enlarged-payload-evaluation.md).
      - [x] Add a missing-popup-trigger settlement/recovery regression and prevent
        repeated hidden writes from feeding the reference observer. The regression
        fails before the idempotent write guard and passes afterward, including
        late-trigger activation and trigger-removal recovery. All 34 focused
        dropdown/choice/theme-switch/tooltip stories and declarative checks pass.
      - [x] Add enlarged-text option, option-group and theme-switch property/gallery
        probes. All 630 final native conditions, 11,655 focus checks, 4,515 passive
        payload observations, 1,050 choice-owner observations, 4,095 theme-scope
        observations and 1,890 theme selections pass. No example/documentation
        clipping remains. Preserve supplemental tooltips and super-compact sizing.
        See the [choice evidence](../packages/cem-components/docs/enlarged-choice-evaluation.md).
      - [x] Add rapid focus-scroll diagnostics comparing live choices, runtime-free
        listboxes and native selects. Eight browser-default comparisons pass;
        single-select Space leaves selection unchanged, while multi-select Space
        prevents default and toggles selection.
      - [x] Investigate rapid Tab/reverse-Tab listbox focus scrolling. The probe's
        preceding unsupported single-select Space press caused Chromium page
        scrolling. Remove that press and all three 300ms pauses; retain strict
        focus visibility. All 210 native conditions, 2,100 focus checks, 30 focused
        select/tooltip stories and declarative verification pass. Supplemental
        tooltips and super-compact sizing are unchanged. See the
        [rapid-scroll evidence](../packages/cem-components/docs/rapid-choice-scroll-evaluation.md).
      - [x] Verify enlarged-text editing, property radios and preview activation on
        action, icon-button and menu-item property pages across themes/densities.
        Adopt the approved normal-flow action preview to fix partial Firefox
        focus visibility at 200% text resize. All 315 native conditions, 9,135
        focus checks, 2,415 property-change checks, 60 focused component/tooltip
        stories and declarative verification pass. All 105 super-compact
        conditions retain zero target floors. Supplemental tooltips are unchanged.
        See the [property-page evidence](../packages/cem-components/docs/enlarged-command-properties-evaluation.md).
      - [x] Add enlarged-text probes for menu property/gallery and LTR/RTL
        navigation routes. Add page-owned clearance and rendered-owner startup
        checks. Complete the 420-condition coverage with the two affected Firefox
        batches (96 conditions) reverified after the shared return-focus repair;
        the other 324 passing rows retain their earlier baseline. See the
        [menu evidence](../packages/cem-components/docs/enlarged-menu-evaluation.md).
      - [x] Implement approved nearest scrolling for offscreen return-focus
        targets. A browser regression fails before the fix and passes afterward;
        all 48 focused stories, runtime build, declarative verification and the
        Chromium/Firefox LTR/RTL keyboard suite pass. The 96 rerun conditions
        include 2,160 focus checks and 32 super-compact zero-floor checks.
        Preserve supplemental tooltips, visible targets, outside focus and
        return-focus=none/disabled/detached guards.
      - [ ] Add enlarged-text source-editor property/gallery probes: native
        multiline editing, caret/scroll access, undo/redo, readonly/disabled
        recovery and bounded layout across themes/densities. Initial Light
        Chromium pilot: 12 conditions, six failures; 20 focused stories pass.
        Resolve the pending fill-mode minimum decision, investigate partial focus
        visibility and gallery Tab traversal, then run the full 210-condition
        matrix. See [editor evidence](../packages/cem-components/docs/enlarged-source-editor-evaluation.md).
      - [ ] Extend stressed activation/editing to the remaining five HTML pages;
        next: source-editor property/gallery, workspace property/gallery, then
        the playground index.
        Geometry alone does not close MW-10.
  - [ ] MW-11: publish a per-feature browser support/refusal matrix; run WebKit
        on a supported host and physical keyboard/touch plus NVDA/VoiceOver checks.

## Menu keyboard navigation

- [x] Run the prototype’s keyboard and activation cases against the [LTR](../packages/cem-components/playgrounds/cem-menu-keynav.html) and [RTL](../packages/cem-components/playgrounds/cem-menu-keynav-rtl.html) production menus. Chromium and Firefox passed horizontal, vertical, standalone, branch-preview activation, disabled-item and Tab cases, plus inherited `keynav` and native form keys. Reproduce with `node tools/scripts/verify-cem-menu-keyboard-poc.mjs --component` after building `cem-elements`.

- [x] Exercise the radio/button prototype in separate LTR and RTL documents, each with horizontal and vertical menus. Verify native sibling moves, root leaf fallbacks, nested popup entry/return and branch switching in Chromium and Firefox.
- [x] Use one native control per item in the LTR and RTL samples. Verify adapter-owned arrows, one Tab stop per menubar and native activation with `node tools/scripts/verify-cem-menu-keyboard-poc.mjs`.

## CEM application acceptance

- [x] **Run the two-editor Save As scenario through the CEM runtime** in both
  light DOM and iframe hosts. Give editors A and B distinct drafts. From A,
  open the host File menu and invoke `file.save-as`. Move focus to B and edit
  it while A’s nonmodal form stays open. Exercise these cases in each host.
  [Command design and verification](../packages/cem-components/docs/command.md#implementation-and-verification)

  - Enter a recognizable test destination in A and switch the UI to French.
    Verify the form preserves the input and focus, and shortcuts become
    available only when the controls and binding registry agree. Submit and
    confirm exactly one write of A’s pinned revision. B keeps its edits.
    Verify the raw destination stays out of event projections, snapshots,
    diagnostics and shared storage during editing and after the form closes.
  - Revoke Save while its old label is visible. Try the menu and shortcut,
    then deliver a late locale acknowledgment. Verify zero writes.
  - In a successful run, hold the service receipt after the write commits.
    Close A, reopen it, then deliver the receipt. Verify one host outcome,
    one write in total and zero callbacks to the closed or replacement editor.

  Verified in Chromium and Firefox with `nx run cem-elements:test:two-editor-save-as`.
  Each successful case checks the contents of the temporary file written by the service.

- [x] **Check the spoken “Open 1.234 files” fallback and the nonmodal form.** Captured
  screen-reader audio and the speech trace on 2026-11-30 with headed Firefox
  (Gecko 150.0.2), Orca 50.3, Speech Dispatcher 0.12.1 and eSpeak NG 1.52.0 on
  Ubuntu 26.04. Orca used automatic language switching with its default setting
  enabled and a French baseline voice. The installed eSpeak voice set included
  English (Great Britain), French (France) and German. The example used French
  UI, an English fallback label and `de-DE` number formatting.
  - **Decimal reading reproduced.** Orca selected English (Great Britain) and
    sent “Open 1.234 files”. The recording captured the phrase. For the exact
    utterance and voice, eSpeak's phoneme trace spells out “one point two three
    four”, which does not communicate the integer 1,234.
  - **Return to French passed.** Focusing the next control, “Fichier”, returned
    the synthesizer to French (France), confirmed by the `fr-fr` speech trace.
  - **Place retained in the nonmodal form.** Switching from French to English
    left focus on the same file-path field with `brouillon.txt` intact. During
    the switch Orca repeated the field value and required state. The full form
    announcement from opening did not repeat. Moving to the next field
    announced “Content type” and “Choose a format” with the French voice.
  [Per-message language and formatting](../packages/cem-components/docs/localization.md#per-message-language-and-formatting)

- [x] **Preserve the integer in mixed-locale command speech.** The desktop
  command adapter uses the same count in both presentations. It renders
  `Open 1.234 files` and exposes `Open 1,234 files` with `lang=en`.
  Firefox with Orca and eSpeak NG announced “one thousand two hundred and
  thirty-four” and returned to the French voice at “Fichier”. Browser
  assertions cover both presentations in Chromium and Firefox in light DOM
  and iframes. [Message formatting](../packages/cem-components/docs/localization.md#per-message-language-and-formatting)

- [x] **Diagnose the native form voice after a live locale switch.** The
  browser checks confirm `lang=en` on the field and its native label after
  switching the open form from French to English. Chrome for Testing
  148.0.7778.96 with Orca 50.3 used English for the next “Content type”
  label in the same open form. In Firefox 150.0.2 with Orca 50.3, both “Content type” and “Choose a format” still used French.
  AT-SPI supplied no language on the combo box's embedded text offset and
  Firefox reported the old French locale. Closing and reopening the same
  form in English exposed `language=en` on that offset and Orca selected
  English (Great Britain). The live switch retained focus and the draft
  and did not repeat the entire form.
  [Mozilla’s AT-SPI language cache issue](https://bugzilla.mozilla.org/show_bug.cgi?id=2068657)

- [ ] **Retest the Firefox and Orca live locale switch when Firefox refreshes
  AT-SPI language metadata.** While focus stays on the current field, switch
  the form locale, then move to the next field. Verify its English voice
  and confirm that the draft and focus survive the switch. On 2026-12-01
  Mozilla still listed the issue as open.
  [Mozilla's AT-SPI issue](https://bugzilla.mozilla.org/show_bug.cgi?id=2068657)

- [x] **Verify general virtual-application isolation and lifecycle.** Exercise the guarded
  storage, URL and provider APIs in light DOM and iframe hosts against the `embed-page`
  behavioral reference. Cover named grants, read-only and concurrent shared writes,
  lifecycle fences, portable save/load/clone and physical offload. The two-editor Save As
  scenario above covers a narrower path. [Application acceptance](../packages/cem-components/docs/application.md#acceptance-and-limits)

  - [x] Verify private draft keys and per-app navigation in Chromium and Firefox, in light DOM
    and same-origin iframe hosts. The [browser check](../packages/cem-elements/tests/application-isolation.mjs)
    exercises the application storage service before any element is registered, including
    separate local/session values and refusal of a detached app’s write. An app service and
    a declarative control see each other’s writes. Two editors with the same container-local
    ID retain separate drafts and URLs. Reopening in the other host type in reverse order
    restores each draft. A live cross-tab reader sees only its partition’s update.
    Run `nx run cem-elements:test:application-isolation`.
  - [x] Verify durable named shared stores at the `cem-application` boundary in Chromium
    and Firefox, in light DOM and same-origin iframe hosts. The [browser check](../packages/cem-elements/tests/application-shared-stores.mjs)
    exercises whole-store and key-limited read/write and read-only grants. Editors in one
    host and across tabs race on an expected version. One write commits and one conflicts.
    It also checks unconditional writes, clear and deletion ordering, and a downgrade
    while a write is queued. Run `nx run cem-elements:test:application-isolation`.
  - [x] Verify session-scoped named stores in Chromium and Firefox in light DOM and
    same-origin iframe hosts. The [browser check](../packages/cem-elements/tests/application-shared-stores.mjs)
    reloads two tabs and reissues their grants. Each recovers its own values and versions.
    A fresh tab starts empty. An opener-created tab can clear its initial copy independently.
    The check also covers competing writers, a read-only recipient and a durable store
    with the same owner and ID. Run `nx run cem-elements:test:application-isolation`.
  - [x] Verify write-only named-store grants in Chromium and Firefox, in light DOM and
    same-origin iframes. For durable and session stores, the [browser check](../packages/cem-elements/tests/application-shared-stores.mjs)
    compares the writer’s completion for inserts, overwrites, removals and no-ops while
    a separately granted reader checks the values and versions. Reads, enumeration, clear
    and mutations with a version token are refused. Run `nx run cem-elements:test:application-isolation`.
    [Unit checks for early denial and provider error privacy](../packages/cem-elements/src/lib/internal/runtime-support/shared-store.spec.ts)
  - [x] Verify named-store subscriptions in Chromium and Firefox in light DOM and
    same-origin iframe hosts. The [browser check](../packages/cem-elements/tests/named-store-subscriptions.mjs)
    covers opt-in grants, filtered keys and clears, durable cross-tab commit order,
    session-only delivery and suppression of writer-self and no-op events. It revokes
    a grant during delivery, replaces a live grant and checks unsubscribe. It also
    exercises version 1 store migration, recovery beyond the journal window and a native
    session clear. Run `nx run cem-elements:test:application-isolation`.
  - [x] Verify private session storage at the `cem-application` boundary in Chromium
    and Firefox, in light DOM and same-origin iframe hosts. The [browser check](../packages/cem-elements/tests/private-session-storage.mjs)
    reloads two tabs with same-ID editors mounted in reverse order. Each editor recovers
    its own draft. It also checks opener-copy independence, iframe-only reload and refusal
    of old and new bindings when the page session provider is unavailable.
    Run `nx run cem-elements:test:application-isolation`.
  - [x] Exercise the [browser policy demo](../examples/web/cem-application/index.html) and
    its [browser checks](../packages/cem-elements/tests/application-browser-policy.mjs)
    in light DOM and same-origin frames in Chromium and Firefox. Check mixed per-service
    overrides, read-only access through host and declarative controls, ungranted nested scopes,
    replacement, reload and retained handles. Run `nx run cem-elements:test:application-isolation`.
  - [x] Verify per-API filters for local storage, session storage and named stores at the
    application boundary. The browser checks exercise issuer and recipient masks, literal
    keys, filtered enumeration and subscriptions, write-only keys, whole-store clear and
    revocation before a queued write. Run `nx run cem-elements:test:application-isolation`
    in Chromium and Firefox in light DOM and same-origin iframe hosts.
  - [x] Implement and verify the virtual cookie jar and its application-level filters.
    The browser checks cover URL and cookie identity, full host and path scope on writes,
    write-only and HttpOnly opacity, filtered enumeration and queued notification revocation.
    Verified in Chromium and Firefox in light DOM and same-origin iframes with
    `nx run cem-elements:test:application-isolation`.
  - [x] Implement and verify the IndexedDB primary-key adapter. Browser checks cover typed
    exact keys and ranges, key masks, filtered scans and counts, write-only keys, atomic
    batches, whole-store clear, and revocation before commit or delivery. Verified in
    Chromium and Firefox in light DOM and same-origin iframes with
    `nx run cem-elements:test:application-isolation`.
  - [x] Implement and verify the application-facing Cache Storage adapter. Browser
    checks cover exact GET keys with host, scheme, port, path and query constraints,
    filtered enumeration, write-only privacy, atomic bulk mutation and revocation
    before commit or read delivery. Verified in Chromium and Firefox in light DOM and
    same-origin iframes with `nx run cem-elements:test:application-isolation`.
    [Data API requirements](cem-application-api-firewall-design.md#cookies-storage-and-other-apis)
  - [x] Verify additional IndexedDB rights. Index scans and counts check both the
    index grant and underlying primary-key read rights. Browser checks cover revocation,
    uniqueness privacy, schema mismatch and denial of upgrade and database deletion by
    application handles in Chromium and Firefox in light DOM and same-origin iframes.
  - [x] Validate declarative command access to application APIs and storage. The
    [CEM-ML fixture](../packages/cem-elements/tests/application-data-commands.cem)
    compiles to XML and runs through native form submission. Browser checks cover typed
    parameters, private and shared providers, policy intersection, unsupported operations,
    nested app isolation, revocation, and status-only results in Chromium and Firefox.
    Run `nx run cem-elements:test:two-editor-save-as`.
  - [x] Verify trusted-host IndexedDB maintenance. The browser checks exercise cross-tab
    grant fencing, additive native versionchange, rollback on schema removal, blocked
    deletion and prevention of recreation by retired grants. Verified in Chromium and
    Firefox in light DOM and same-origin iframes with
    `nx run cem-elements:test:application-isolation`.
    [IndexedDB maintenance design](cem-application-api-firewall-design.md#cookies-storage-and-other-apis)
  - [x] Inventory CEM network entry points and fence direct browser loads in runtime
    render plans, native patches and stylesheet publication. Verify zero endpoint hits
    from denied images, responsive sources, frames, hints, scripts, refresh, form
    submission and CSS resource syntax, and retain the transport revocation checks.
    Verified in Chromium and Firefox in light DOM and same-origin iframes with
    `nx run cem-elements:test:application-network`.
    [Network entry point inventory](cem-application-api-firewall-design.md#network-entry-point-inventory)
  - [x] Enforce network policy before publishing server-rendered application
    markup. Refuse unmanaged live URLs and styles, keep dormant template
    resources inert, and verify zero requests to blocked destinations on first
    paint and during canonical hydration in light DOM and same-origin iframes
    in Chromium and Firefox with `nx run cem-elements:test:ssr-canonical-hydration`.
  - [x] Fence application-owned preview loads. Verify offline live and artifact
    frames, deployment and application grant intersection for GraphQL and WASM,
    preloaded factory admission, redirect refusal, and ancestor revocation
    during streaming and after publication. The loopback endpoint checks run
    in Chromium and Firefox in light DOM and same-origin iframes with
    `nx run cem-elements:test:application-network`.
  - [x] Verify template module cache and in-flight load reuse. Pin the declaring
    and consuming app grants on each import edge. Check same-grant reuse,
    independent acquisitions, transitive denial, ancestor revocation, and
    reacquisition in Chromium and Firefox in light DOM and same-origin iframes.
    Run `nx run cem-elements:test:application-network`.
  - [x] Verify app-selected worker resource authority across the worker boundary.
    Keep fetching in the host and recheck the original grant at worker dispatch
    and publication. Verify denied requests, revocation while document bytes are
    queued, late import and render replies, cleanup, and fresh admission with
    real processing workers in Chromium and Firefox in light DOM and same-origin
    iframes. Run `nx run cem-elements:test:application-network`.
  - [x] Verify retained stylesheet cache reuse and SSR proof reads against the
    consuming application's grant. Browser checks cover warm and in-flight CSS
    reuse, transitive denial, independent styling, and revocation. SSR checks
    cover declaration, payload and stylesheet receipts, cross-origin host
    grants, cached declaration reuse and revocation mid-proof.
    Verified in Chromium and Firefox in light DOM and same-origin iframes with
    `nx run cem-elements:test:application-network` and
    `nx run cem-elements:test:ssr-canonical-hydration`.
    [Network entry point inventory](cem-application-api-firewall-design.md#network-entry-point-inventory)
  - [x] Add explicit rights-limited browser group delegation. Verify inherited storage
    filters, read/write ceilings, provider identity, nested revocation and replacement
    in Chromium and Firefox in light DOM and same-origin iframes with
    `nx run cem-elements:test:application-isolation`.
  - [x] Specify and verify rights-limited IndexedDB delegation. Check store, operation,
    primary-key and index ceilings, atomic rollback on ancestor revocation, and
    native generation changes in Chromium and Firefox in light DOM and
    same-origin iframes. Run `nx run cem-elements:test:application-isolation`.
  - [x] Specify and verify cross-origin provider adapters for named stores and IndexedDB.
    Covered exact origins and frame identity, rights and key filters, subscription
    delivery, atomic rollback on upstream revocation, and fresh grants after navigation.
    Verified with cross-origin iframes in Chromium and Firefox using
    `nx run cem-elements:test:application-isolation`.
    [Grant contract](cem-application-api-firewall-design.md#cross-origin-provider-grant-contract)
  - [x] Verify ancestor stop fences. A container pause retires descendants' command
    routes, browser service handles, subscriptions and network leases. The fixture
    covers late command and HTTP replies, WebSocket closure, IndexedDB rollback,
    a child that stays independently paused, and a current-epoch locale barrier
    before fresh access. Verified in Chromium and Firefox in light DOM and
    same-origin iframes with `nx run cem-elements:test:application-isolation`.
    [Stop and resume contract](../packages/cem-components/docs/application.md#ancestor-stops-for-guarded-services)
  - [x] Verify portable application save/load/clone for selected private drafts and
    the logical URL. Cover native artifact validation, in-place load, fresh
    restoration after close and reload, clone identity and storage, rollback,
    unsettled effects and retired handles/routes. Run
    `nx run cem-elements:test:application-isolation` in Chromium and Firefox in light
    DOM and same-origin iframes.
    [Portable application state](../packages/cem-components/docs/application.md#portable-private-state-in-the-application-manager)
  - [x] Verify physical offload for a leaf application on a shared runtime.
    Require a current checkpoint for every live CEM owner and an acknowledged
    surviving-host copy before release. The fixture covers omitted owners,
    unsettled effects, stale edits, handoff refusal, sibling commands and rendering,
    and restore with complete owner coverage and current grants. It repeats offload
    after restore. Verified in Chromium and Firefox in light DOM and same-origin
    iframes with `nx run cem-elements:test:application-isolation`.
    [Shared-runtime offload](../packages/cem-components/docs/application.md#application-offload-on-a-shared-runtime)
  - The two-editor Save As gate also covers grant revocation and receipts after editor
    replacement.
    [Implementation order](../packages/cem-components/docs/application.md#missing-capabilities-and-implementation-order)

- [x] **Restore provider-backed controls across DOM recreation.** Restore a scalar
  edit while fresh grants reload HTTP and text storage data. Cover narrowed
  HTTP access, retired handles, live storage updates and zero replay of
  commands, writes, or input events. A real new edit can write under the
  current grant. Verified in Chromium and Firefox in light DOM and same-origin
  iframes with `nx run cem-elements:test:application-isolation`.
  [Recreating provider-backed controls](../packages/cem-components/docs/application.md#recreating-provider-backed-controls)

- [x] **Offload and restore a nested application tree.** Require a current
  checkpoint and settled effects for every registered app. The fixture rejects
  omitted descendants, unregistered children, and edits made during host
  handoff. It verifies rollback after a grandchild write fails, complete
  draft restoration, a child that stays paused, and new command and storage
  grants without replay. Unrelated apps keep running. Verified in Chromium and
  Firefox with light DOM and nested same-origin iframes using
  `nx run cem-elements:test:application-isolation`.
  [Atomic tree offload and restore](../packages/cem-components/docs/application.md#atomic-tree-offload-and-restore)

- [ ] Diagnose the runtime inventory refusal in the Storybook
  `Widget Fresh Runtime Resume` and `Widget Fresh Runtime Refusals`
  cases. Both fail at retirement with `cem.runtime.inventory.incomplete`
  on the unchanged `4c6c5328` baseline and with the MW-06 changes.
  The separate `Non Form Widget Contracts` case passes.
  [Checkpoint stories](../packages/cem-elements/src/lib/checkpoint-publication.stories.ts)

- [x] **Deliver versioned localized text resources.** Pin the v1 message vocabulary,
  declarative `locate` and `text-key` binding, and read-only `locate(lang)` view.
  The browser fixture verifies CEM-ML, JSON, YAML and mapped CSV lookup parity and
  native source provenance. It checks declared fallbacks, empty and missing text,
  plurals and selects, rejected and stale catalogs, adoption of matching SSR text,
  and deferred loading while paused with a single publication on resume. Verified
  in Chromium and Firefox in light DOM and same-origin iframes with
  `nx run cem-elements:test:application-isolation`. Native tests verify source
  coordinates and refusal of executable nodes. The spoken mixed-locale count and
  return to French are recorded above, with the Firefox live-form voice retest open.
  [Message and binding design](../packages/cem-components/docs/localization.md#version-1-message-catalogs-and-text-binding)

- [x] **Connect localized resource publication to general command and shortcut dispatch.**
  The browser fixture adopts a canonical server-rendered control, publishes
  catalog text to command controls and an edited nonmodal form, and installs the
  winning shortcut profile. It covers initial hydration and resumed-epoch
  dispatch fences, supersession, owner retirement, revocation, restoration and
  failed restoration. No deferred key, click, submit or stale accelerator
  callback is replayed. Verified in Chromium and Firefox in light DOM and
  same-origin iframes with `nx run cem-elements:test:two-editor-save-as`.
  [Locale publication and command dispatch](../packages/cem-components/docs/localization.md#locale-publication-and-command-dispatch)

### Resource-backed command verification

The completed two-editor scenario above covers the desktop write, grant revocation during
French locale publication, and a receipt arriving after editor replacement. Extend that
fixture where a case needs two editors. The following checks cover the rest of the
[command design](../packages/cem-components/docs/command.md).

- [x] **Validate command definitions and invocation identity in native tests.** Exercise schema
  changes, scalar and native parameter profiles, locale-neutral values, duplicate command IDs,
  handler eligibility, claim and cancellation order, stale contexts and result correlation.
  Replay an invocation ID and verify its effect occurs at most once. Issue two Copy commands
  with identical parameters and distinct invocation IDs and verify each runs once.
  Run `cargo test -p cem-ml --test resource_command`. The native coordinator reads the Save As
  manifest and retains native parameters through the endpoint call. The tests also cover
  terminal results delivered out of order and revocation during a guard.
- [x] **Verify untargeted Blink reaches both eligible handlers once.** Register red (one
  second) and blue (two seconds) at one owner. Assert distinct delivery identities under
  one invocation and a single terminal result after both settle. Address red by handler ID
  and verify blue receives zero deliveries. The native fixture parses both invokers and the
  owner-local handler declarations. It settles the simulated one- and two-second timers in deadline order.
  Replay, duplicate receipts, ineligible targets, and revocation between starts are covered.
  Run `cargo test -p cem-ml --test resource_command blink_` in the workspace.
- [x] **Reject duplicate single-recipient Save As registrations before prompting.**
  The native `resource_command` suite checks both untargeted and explicitly addressed
  invocations. The two-editor browser test checks `unavailable` with `duplicate-handler`,
  zero parameter dialogs constructed, zero picker calls and zero writes. B can save while
  A has duplicates. With one registration each, both save their own drafts. Verified in
  light DOM and same-origin iframes in Chromium and Firefox with an instrumented picker.
- [x] **Save the clicked document in unfocused editor B.** The two-editor test keeps focus in
  A while right-clicking B's second document. Both owners register `document-save`.
  Removing B's matching ID disables Save As. With the ID restored, only the revision
  captured on right-click reaches the file service, even after B's draft changes.
  Verified in light DOM and same-origin iframes in Chromium and Firefox with
  `nx run cem-elements:test:two-editor-save-as`.
- [x] **Verify routing from a projected editor in light DOM and iframe hosts.** The shared
  File menu saves A’s pinned revision after focus moves to B. A’s guard can cancel the write.
  Disabling A leaves Save As disabled even though its layout has a handler. The layout receives
  zero observations, guard calls, claims or results. The browser test checks the owner’s
  request/start/result slices and the caller’s invocation ID and status. Reassigning the same
  rendered editor during parameter entry makes the pending request unavailable. Only a fresh
  invocation reaches the new owner. Verified in Chromium and Firefox, in light DOM and
  same-origin iframes, with `nx run cem-elements:test:two-editor-save-as`.
- [x] **Verify resource-bound controls and keyboard dispatch.** The two-editor suite
  exercises both spellings on the shipped action, icon button and menu item. Conflicting
  bindings disable the button and report a diagnostic. Native popover and custom HTML
  commands reach their receivers once. Held shortcut repeats leave Save As closed.
  The task takes focus across frames, returns it to the invoker and preserves newer
  outside focus. Final submit opens an activation-gated browser popup. Consuming activation
  first produces `activation-unavailable` and zero additional writes. A canonical
  server-rendered toolbar button survives hydration and a label rerender without invoking.
  Verified in light DOM and same-origin iframes in Chromium and Firefox with
  `nx run cem-elements:test:two-editor-save-as`.
- [x] **Verify nonmodal parameter forms in both hosts.** The two-editor suite checks
  invoker and definition overrides, owner-local same-ID templates and declarations,
  and localized schema fallback. Missing explicit references, ambiguous resources,
  invalid field bindings and unsupported required types end before a dialog opens.
  Invalid input keeps the form open and focuses the field. Switching to B and changing
  locale preserves A’s draft. Submit writes A’s pinned revision once, cancel writes
  nothing, and closing A reports one unavailable result to the host. B keeps its focus
  and content. Verified in light DOM and same-origin iframes in Chromium and Firefox
  with `nx run cem-elements:test:two-editor-save-as`.
- [x] **Verify destination privacy and Save As outcomes across host profiles.** The two-editor
  suite enters a recognizable path or suggested name in both custom and generated forms.
  It checks event projections, validation, snapshots, SSR exports, diagnostics, shared
  preferences and checkpoints during editing, after locale changes and after teardown.
  The desktop service writes the pinned bytes. Browser cases inject picker denial and
  dismissal, reject a real staged stream close and verify the previous file contents.
  Successful close adopts only the written revision. A later edit stays dirty. Explicit
  download handoff reports **Download requested** and preserves the existing save binding.
  Verified in Chromium and Firefox in light DOM and same-origin iframes with
  `nx run cem-elements:test:two-editor-save-as`.
- [x] **Verify host receipt reconciliation.** The File menu receives its projected result once
  after the writing editor closes. Duplicate and contradictory receipts preserve the first
  confirmed outcome and the published checkpoint. Tests distinguish confirmed failure from
  missing evidence, and cover a late confirmation after a terminal result. A reconnected
  editor can read one granted operation. Sibling, stale and revoked readers receive no status.
  Reloading the host loses unretained evidence and issues no write. Covered in light DOM and
  same-origin iframes in Chromium and Firefox by `nx run cem-elements:test:two-editor-save-as`.
- [x] **Verify cross-application command permissions and lifecycle.** The File menu pins a selected
  or explicitly targeted child export while the focused editor owns its shortcut. Parent services
  validate named scalar parameters, refuse upward context writes and require a separate grant per
  child. The browser checks cover sibling mediation, loop refusal, private defaults, denied
  self-joining, per-family sharing and refusal without provider fallback. Pausing an app or its
  container fences existing routes. Loading a replacement and cloning editor data require fresh
  grants and do not replay work. Verified in light DOM and same-origin iframes in Chromium and
  Firefox with `nx run cem-elements:test:two-editor-save-as`.
- [x] **Verify browser-accessible command presentation during locale changes.** The
  two-editor suite covers accessible names, the effective shortcut, enabled and busy
  state, a preserved checked state, and focus during a nonmodal form locale change
  and a pending write. It exercises a long Hebrew label, RTL direction, an inherited
  theme and forced colors in Chromium and Firefox in light DOM and same-origin
  iframes. The separate “Open 1.234 files” check above records the speech results.
  Verified with `nx run cem-elements:test:two-editor-save-as`.

## Amsterdam presentation samples: active Studio priority

Completed 2026-11-04. The [completed delivery archive](archive/todo-completed-amsterdam-delivery-2026-11-04.md#amsterdam-presentation-samples-active-studio-priority)
preserves ordinary sample identities, fixtures and verification. Preserve the
accepted Login/Supplier sources, independent copies and credential policy.

## Amsterdam presentation, setup and rehearsal

Completed on explicit owner confirmation, including rehearsal acceptance,
material freeze and archive. The [final handoff](presentation/declarative-amsterdam-2026-handoff.md)
and [completed actions](archive/todo-completed-amsterdam-delivery-2026-11-04.md#amsterdam-presentation-setup-and-rehearsal)
retain publication, slide/kit identities, verification and historical limitations.
Continue with the [browser and CLI SSR follow-ups](#browser-and-cli-ssr-follow-ups).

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
      fixture race above is not claimed as proof of their cause. Preserve all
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

- [x] Verify both pinned [ARIA profiles](cem-element-aria-reference-profile.md)
      with Chromium and Firefox plus Orca on Linux. The 24 headed cases cover
      both modes, authored target orders and repetitions, and both invalid
      states. Chromium's AT-SPI bridge removed repeats and Firefox preserved
      them. Firefox exposed the error relation in both states. Orca announced
      errors only while invalid, with variable order for distinct messages.
      Separate details-target navigation remains unverified. The DOM kept the
      ordered draft sequences and the draft stays opt-in.
      [Browser and Orca evidence](archive/aria-atspi-orca-2026-12-01.md)

- [x] Verify both pinned ARIA profiles with Edge and Firefox plus NVDA on
      Windows. The 24 headed cases cover worker and fallback, both invalid
      states and the two Draft target orders. Edge dropped repeated relations
      and Firefox preserved them. NVDA's details cycle followed the exposed
      targets and its focus announcement read the first error only while
      invalid. Native and literal controls matched.
      [Windows and NVDA evidence](archive/aria-ia2-nvda-2026-12-01.md)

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

## Autocomplete and suggestions design for CEM inputs

The shared controller, declarative field composition, native profiles and
host-integrated fixtures are implemented. Remaining acceptance uses the
[suggestions acceptance record](../packages/cem-components/docs/suggestions-acceptance.md)
and its repeatable device procedures; automated input does not establish
physical-device or spoken assistive-technology coverage.

- [ ] Complete physical touch/pen, real keyboard/IME, screen-reader and mobile
      viewport runs for both field providers. Record browser/OS/device/AT versions
      and exact outcomes. Verify tap preserves the editor/caret, pan scrolls,
      terminal IME keys neither select nor submit, and active-row/status
      announcements preserve the field's label/help. Run the plain overflow-box
      touch baseline: the automated gesture did not scroll it in this environment,
      and a wheel-scroll pass does not substitute for touch-pan evidence.

- [x] Verify desktop native datalist picker selection and filtering in headed
      Chromium and Firefox with both field providers and a plain native input.
      Clicking the visible One option from a blank numeric or text field yielded
      value and FormData `1`. Both browsers matched their plain-input baseline
      at `1`. Source withdrawal preserved the value and ordinary editing.
      See the [desktop acceptance record](../packages/cem-components/docs/suggestions-acceptance.md#desktop-native-picker-acceptance-2026-12-01)
      for browser versions, picker captures and native validation coverage.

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

## Deferred Roadmap Work

- [x] Verify native graph-converter parity before expanding bootstrap conversion
      stages. YAML-to-generic-CEM resolves through the YAML package and uses the
      standalone typed data importer and CEM writer. XML-to-DOM uses the literal
      XML importer and publishes the canonical binary or a DOM JSON view.
      The [CLI parity fixture](../packages/cem_ml_cli/tests/graph_converter_parity.rs)
      checks byte-identical CEM and DOM binary output, equivalent DOM JSON,
      namespaces and XML node kinds, schema-only converter targets, and refusal
      without overwriting prior output for invalid sources. The
      [bootstrap CLI suite](../packages/cem_ml_cli/tests/project_bootstrap.rs)
      also verifies the XML-to-native-template preset with original and
      relocated sources and the planned multi-input pipeline.

The Edge/SSR host fixtures belong to Phase 3.5 after the browser substrate is
stable. Moving `@epa-wg/custom-element` into the monorepo and deciding final
legacy XSLT preservation belong to Phase 3.6. Swift/Xcode plus Kotlin/Compose
compile gates remain Phase 8. Live Figma UI Kit and prototype work is deferred
until final [Phases 10 and 11](../roadmap.md#phase-10---figma-ui-kit). Their
checklists live only in the roadmap. Finish and verify `cem-elements` and the
declarative `cem-components` migration first, then the remaining non-Figma phases
through Phase 9 release governance.

- [x] Implement and verify config-driven whole-page DCE CLI compilation for
      HTML, explicit CEM-ML pages and opted-in `.cem.md`. A graph can select the
      packaged `builtin:cem-elements/ssr-page.cemt` without a checkout path.
      The [native CLI fixture](../packages/cem_ml_cli/tests/ssr_cli.rs)
      covers mixed-profile fan-out, independent source/page/output identities,
      deterministic HTML across output roots, report and source-map sidecars,
      and atomic refusal. The
      [Node browser fixture](../packages/cem_ql/tests/verify-ssr-config-hydration.mjs)
      checks Chromium and Firefox against a client-first render for all three
      source profiles. Matching output retains the article and canonical island
      without rerendering. A tampered range keeps its nodes and refusal marker.

- [x] Admit scoped module maps and external CEMT imports for passive inline declarations
      in the [whole-page SSR profile](cem-ml-cli-ssr-design.md). The
      [CLI and browser fixture](../packages/cem_ql/tests/verify-ssr-template-modules.mjs)
      covers a nested DCE group, a referrer scope overriding the default mapping,
      owner precedence and the nested map's fallback. Chromium and Firefox
      compare with the client render, retain the original nodes on adoption,
      and refuse stale or ungranted modules. A CLI refusal preserves existing
      HTML and readiness outputs.

- [x] Adopt the registered CEMT SSR participant contract for `cem-demo-element`.
      The shared worklist and readiness proof cover passive inline HTML,
      CEM-ML, source-only views and nested DCE instances from the page registry.
      Chromium and Firefox retain source and live nodes and focus during
      adoption, and refuse altered proof without rebuilding.
      See the [participant contract](cem-ml-cli-ssr-design.md#73-component-ssr-participants).

- [x] Prove SSR imports from an authored inline document import map and
      an external declaration root. A nested stateful group can adopt the
      verified closure, keep pre-hydration form edits and focus, and process
      subsequent input without rereading dependencies. Chromium and Firefox
      refuse stale maps, stale dependencies, and ungranted reads before
      committing the group.

- [x] Prove external SSR import maps by their resolved URL, exact response
      bytes, map-relative module base, and the grants of all consuming hosts.
      Chromium and Firefox cover light DOM and same-origin iframes, shared
      reads across declarations, and refusal of changed, redirected, or
      ungranted maps without rebuilding the rendered group.

- [x] Admit authored nested DOM declaration registries in SSR. Native
      settling checks visibility and preserves registry ownership. Chromium
      and Firefox verify inherited declarations, map and module resolution,
      grants and refusal of moved hosts, declarations, or registries in light
      DOM and same-origin iframes.

### Browser and CLI SSR follow-ups

- [x] Admit explicitly granted HTML and CEM-ML demo sources and authored
      presentation regions. Chromium and Firefox verify in-place adoption,
      source-relative HTML links, preserved wrapper order, and refusal of
      stale, redirected, or ungranted sources in direct and iframe hosts.

- [x] Settle resource-free inline declarations owned by a live demo fragment.
      The [participant fixture](../packages/cem_ql/tests/verify-ssr-demo-participant.mjs)
      verifies two independent demo registries in light DOM and same-origin
      iframes in Chromium and Firefox. Both keep their DOM and focus during
      adoption. Moved registries or declarations are refused, and the native CLI
      refuses an out-of-scope instance without replacing published artifacts.

- [x] Verify explicit HTML payload envelopes in nested demo instances.
      The participant fixture covers typed and untyped HTML templates and
      refusal of changed canonical payload in light DOM and same-origin
      iframes in Chromium and Firefox.

- [x] Verify resource-free scoped styles on demo-local declarations. The
      participant fixture checks in-place adoption, computed styles, and
      refusal of missing or changed style nodes and CSSOM rules in both
      browsers and host types. The CLI refuses imports and URL-valued
      stylesheet assets without replacing published artifacts.

- [x] Verify exact stylesheet, bootstrap and import-map publication grants
      for an SSR page. The [browser fixture](../packages/cem_ql/tests/verify-ssr-hex-grid.mjs)
      covers allowed and refused grants, light DOM and same-origin iframes
      in Chromium and Firefox, and shared declarations and exact image
      resolution grants in the nine-example client gallery.

- [x] Finish native SSR and hydration of the full hex-grid gallery. The
      [browser fixture](../packages/cem_ql/tests/verify-ssr-hex-grid.mjs)
      verifies all nine examples in Chromium and Firefox. Their published
      links, images, and source views retain node identity and focus. The
      export leaves all 38 image requests deferred. The browser resolves
      against the declaration's resource base, checks the consuming app's
      grant, and clears the displayed image on revocation. Generated host
      defaults and nested HTML payloads are covered by the retained proof.

The native coordinator, readiness proof and named CLI exports are complete.
Browser adoption covers passive inline HTML, SVG and MathML, inert native
CEM source payloads, nested participants and resource-free scoped CSS.
Stateful groups with compatible declarations and HTML payloads support owned
scalar slices, local forms, projected controls and verified stylesheets. Verified
external declaration sources and CEMT module closures can participate.
The CLI publishes scoped CSS from explicitly mapped stylesheet imports and
accepts a single authored HTTP(S) document base. Direct and concrete config
page reads and native HTML parsing share the original SSR CPU budget.
The [SSR completion index](archive/todo-completed-index-2026-11-09.md#ssr)
links the corresponding design and verification records.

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
