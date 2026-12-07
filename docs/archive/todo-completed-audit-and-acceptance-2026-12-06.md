# Completed audit and acceptance checklist — 2026-12-06

Historical completed work moved from [the active TODO](../todo.md). This archive
retains decisions, verification counts and evidence links; it is not an active
execution checklist. Open descendants remain in TODO.

## Session handoff reminder

- [x] Clear context after the source-editor matrix is resolved, documented,
  committed and pushed, before starting workspace pages (recommended boundary).
  The next session should read `CLAUDE.md`, this checklist and the
  [editor evaluation](../../packages/cem-components/docs/enlarged-source-editor-evaluation.md),
  then inspect `git log -1 --oneline` and `git status --short` before continuing.
  Do not clear during a running browser batch or with an undocumented failure.
- [x] Record the completed workspace verification and recommend clearing context
  after commit/push, before the playground-index batch. No workspace decision
  remains open; exact verification is in the
  [workspace evaluation](../../packages/cem-components/docs/enlarged-workspace-evaluation.md).
- [x] Review the workspace handoff before the playground-index batch: read
  `CLAUDE.md`, this checklist and the workspace evaluation, then inspect
  `git log -1 --oneline` and `git status --short`. The user continued this session.
- [x] Review the index handoff and distinguish native keyboard checks from
  spacing/coarse-pointer evidence before the MW-10 coverage review. The user
  continued this session.
- [x] Review the field/choice spacing handoff before starting target-spacing and
  emulated-touch checks. The user continued this session.
- [x] Review the target-spacing pilot handoff. The user approved demo-owned gaps
  first and retained canonical rows, tooltips and super-compact sizing.
- [x] Review the demo-gap repair handoff before the full pointer/open-state
  matrix. The user continued this session.
- [x] Review the field/choice pointer handoff before the dialog/tooltip family.
  The user continued this session.

## Component web audit and runtime coupling

    - [x] Audit each direct/composed capability for component-specific
          coupling. Remove any such dependency by expressing the component
          declaratively over generic native APIs. Generic interaction-pattern
          capabilities are allowed; their names alone do not establish a violation.
          Completed foundation checks and the 59-component inventory are in the
          [snapshot](../archive/todo-snapshot-2026-11-23.md#studio-project-build-command);
          use the [coupling audit](../cem-capability-coupling-audit.md) for reader status.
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
        the [audit report](../cem-capability-coupling-audit.md). Seventeen use generic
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
  - [x] MW-05 define the [native table and sort-header composition](../../packages/cem-components/docs/native-table-design.md)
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
          [Windows speech evidence](../../packages/cem-components/docs/native-table-design.md#windows-nvda-verification)
  - [x] MW-06: use a single scrollable row for horizontal tabs and conditional
        panel entry stops. Manual activation, stable IDs and retained payloads
        stay intact. [Tabs contract](../../packages/cem-components/docs/tabs-contract.md)
    - [x] Verify narrow LTR/RTL layouts, local scroll reveal, empty and
          static-first panels, direct control entry, reverse tabbing and
          retained edits with trusted keyboard input. All eight tabs stories
          passed in Chromium and Firefox. Chromium forced colors and the
          non-form widget checkpoint story also passed.
  - [x] MW-07: forward native editing attributes and accessible names on
        `cem-field`, `cem-text-field`, and `cem-textarea`. Explicit labels
        target stable native control IDs. [Field contract](../../packages/cem-components/docs/field-controls-contract.md)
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
      [contract decisions](../../packages/cem-components/docs/tooltip-contract.md#mw-08-interaction-decisions)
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
          alternatives in the [MW-09 assessment](../../packages/cem-components/docs/native-control-evaluation.md).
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
      - [x] Allow source-editor fit=fill to shrink while retaining the content-mode
        minimum. Add a bounded-scroll/content-mode regression; all 21 editor and
        tooltip stories plus declarative verification pass.
      - [x] Complete source-editor property/gallery enlarged-text verification
        with the approved shared nearest focus reveal. The generic runtime
        regression fails before the repair and passes afterward, including
        redirected focus, disconnect/reconnect, oversized surfaces and retained
        selection/inner scroll. All 22 focused stories, runtime build and
        declarative verification pass. The full 210-condition matrix passes:
        3,255 focus, 1,050 caret and 105 bounded-editor checks; all 70 super-compact
        conditions retain zero floors and all 42 configurations restore geometry.
        See [editor evidence](../../packages/cem-components/docs/enlarged-source-editor-evaluation.md).
      - [x] Add opt-in shared focus reveal for projected native controls and adopt
        it in the canonical workspace. Share geometry with plaintext-editor;
        preserve native input, focus, selection and inner scroll. Cover opt-in,
        lifecycle, scroll-padding and stateless checkpoint admission with fixtures.
        All 35 distinct focused stories, runtime build and declarative gate pass.
        The repaired Light Chromium pilot passes all 12 interaction conditions.
      - [x] Finish workspace property/gallery enlarged-text verification using the
        approved demo-owned full-width wrappers with natural height below 1200px
        and bounded desktop height. The actual-gallery regression covers all ten
        examples at 320/640/900/1280px. All 210 native conditions pass: 6,090 focus,
        1,050 editing and 1,260 region-layout checks, with zero non-code clipping
        or text-edge candidates. All 70 super-compact conditions retain zero
        floors and all 42 configurations restore baseline geometry. Canonical
        sizing defaults and supplemental tooltips are preserved. See
        [workspace evidence](../../packages/cem-components/docs/enlarged-workspace-evaluation.md).
      - [x] Add a playground-index fixture covering all 59 components and 119
        local destinations, all 120 catalog links in forward/reverse Tab order,
        header theme-menu activation/dismissal and representative native link
        navigation. Supplemental tooltips and super-compact sizing are unchanged.
      - [x] Complete enlarged activation/navigation checks for the playground
        index, the last HTML page in this batch. All 105 native conditions pass:
        25,935 focus checks, 630 native navigations and 105 theme-menu cycles,
        with zero clipping/text-edge candidates. All 35 super-compact conditions
        retain zero floors and all 21 configurations restore baseline geometry.
        The declarative architecture gate passes. No production changes needed.
        See [index evidence](../../packages/cem-components/docs/enlarged-index-evaluation.md).
      - [x] Reconcile MW-10 coverage against archived evaluations, probe source and
        raw reports. All 122 HTML pages have native fixture registration, but the
        explicit spacing/target matrices cover only five states on four pages;
        118 page compositions remain outside those matrices. Existing target
        evidence has 420 conditions/16,968 observations with zero rectangular
        conflicts. Repaired text evidence has 420 spacing rows; 336 predate the
        text-edge field and cannot establish zero text-edge candidates. See the
        [coverage review](../../packages/cem-components/docs/mw10-coverage-review.md).
      - [x] Add shared text-spacing interaction checks for field, text-field,
        textarea, checkbox, radio, switch, select and autocomplete property/gallery
        pages (16 pages), with calibrated overrides and exact style restoration.
        All 1,344 browser/theme/density/fine-coarse conditions pass, including
        2,352 focus checks and 75,348 control-restoration observations. All 448
        super-compact conditions retain zero floors; no production changes needed.
        The declarative gate passes. See
        [spacing evidence](../../packages/cem-components/docs/text-spacing-fields-evaluation.md).
      - [x] Refresh the original four-page/five-state geometric sample: 1,680
        observations, including 420 spacing rows, now have text-edge measurements.
        No document overflow or spacing text-edge candidates; retain the documented
        top-layer menu clipping candidates and the narrow action-matrix scroller.
        This refresh does not add interaction-under-spacing coverage to those pages.
      - [x] Add the field/choice target-spacing and native pointer
        fixture: property controls, label-only activation, edit/reset, popup
        selection/dismissal and scroll access at 1280px/320px. Record the bounded
        Light/coarse pilot and original-sample regression before deciding policy.
        Original sample: 420 conditions / 16,968 targets, zero conflicts and stable
        inventories. Firefox Light/coarse: 96 passing conditions / 5,046 targets /
        300 taps, with spacing candidates retained. Chromium fine choice subset:
        24 passing conditions. Chromium coarse family: 60 persisted conditions before the reproducible failure below.
        No production styles/behavior changed; the declarative gate passes.
      - [x] Retain a script-free native typing reproduction and distinguish tap
        hit-position/browser selection behavior from runtime input handling.
      - [x] Verify approved demo-owned gaps with a separately labeled geometric
        matrix, document-width assertions and native pointer regressions. Keep
        the Chromium typing failure asserted and canonical rows unchanged.
        All 2,688 geometric conditions / 141,288 targets fit the document width;
        all non-link conflicts outside retained select rows are cleared. All 896
        super-compact conditions keep zero floors. Light/coarse pointer checks:
        191 pass, one Chromium textarea edit fails at 320px/super-compact. Native
        snapshot evidence also reproduces the earlier compact failure. All four
        layout classes respect a 20px inherited gap override (24 conditions).
        Canonical row/glyph dimensions are preserved; the declarative gate passes.
      - [x] Diagnose Chromium native editing on the textarea property page at
        320px/compact with coarse emulation. `End`/`x` reach the focused writable
        `class` input, but no beforeinput/input follows and its value is unchanged.
        Isolated reproductions and event traces are retained; keep the assertion
        and distinguish browser/driver editing state from runtime behavior before
        resuming the full family matrix. Script-free copies reproduce center-tap
        failure; left-side taps and mouse clicks edit successfully. Removing scroll
        padding or waiting does not repair it. Live repeats can pass; no runtime
        workaround or native-editing closure is claimed. See the
        [diagnosis](../../packages/cem-components/docs/target-spacing-demo-repair.md).
      - [x] Decide demo-owned separation for super-compact property-field stacks
        and form actions; review canonical dense option rows separately. Preserve
        control dimensions and zero super-compact floors. The user approved demo
        gaps first; canonical option rows remain unchanged. See the
        [target pilot](../../packages/cem-components/docs/target-spacing-fields-evaluation.md).
      - [x] Add an explicit failure-collecting field/choice probe mode: retain
        each failed assertion, reload before the next condition, and exit nonzero
        if any fail. Verify that every planned condition has an outcome.
        The six-condition pilot retains one failure, reloads before continuing,
        and exits nonzero; default fail-fast behavior is preserved.
      - [x] Collect full-theme fine/coarse pointer interactions and open-state
        target geometry for the 16 field/choice pages at 1280px/320px. All 2,688
        planned conditions have outcomes: 2,681 pass; seven Chromium coarse-input
        textarea edits fail at 320px. All 672 open-popup observations fit the
        document width; 224 spacing candidates remain in canonical select rows.
        All 896 super-compact conditions retain zero floors. Collection is
        complete, not native-editing acceptance. No production behavior changed;
        the declarative gate passes. See the
        [pointer matrix](../../packages/cem-components/docs/field-choice-pointer-matrix.md).
      - [x] Calibrate text clipping measurements for native top-layer surfaces:
        ignore clipping above modal/popover owners while retaining internal
        overflow detection; account for intervening scrollports and verify reachable
        versus permanently clipped text in the runner calibration.
      - [x] Add text-spacing interaction and fine/coarse pointer/open-state
        fixtures for the six dialog, dialog-shell and tooltip property/gallery
        pages across themes, densities and 1280px/320px widths. Preserve
        supplemental tooltips and super-compact sizing; stop for production-policy
        decisions. Keep the Chromium native-editing acceptance follow-up in MW-11.
        All 1,008 spacing and 1,008 pointer conditions pass; 1,008 open spacing
        states, 672 open dialogs and 336 tooltip bounds pass. All 35,112 control
        observations restore and all 336 super-compact conditions per matrix
        retain zero floors. Spacing candidates remain open: 2,856 closed targets
        and 112 nonmodal close-button observations. No production changes.
        The original reflow sample passes 120 repeated conditions; an initial
        open-menu readiness timeout is retained separately. See the
        [surface evaluation](../../packages/cem-components/docs/surface-spacing-pointer-evaluation.md).

## Menu keyboard navigation

- [x] Run the prototype’s keyboard and activation cases against the [LTR](../../packages/cem-components/playgrounds/cem-menu-keynav.html) and [RTL](../../packages/cem-components/playgrounds/cem-menu-keynav-rtl.html) production menus. Chromium and Firefox passed horizontal, vertical, standalone, branch-preview activation, disabled-item and Tab cases, plus inherited `keynav` and native form keys. Reproduce with `node tools/scripts/verify-cem-menu-keyboard-poc.mjs --component` after building `cem-elements`.

- [x] Exercise the radio/button prototype in separate LTR and RTL documents, each with horizontal and vertical menus. Verify native sibling moves, root leaf fallbacks, nested popup entry/return and branch switching in Chromium and Firefox.
- [x] Use one native control per item in the LTR and RTL samples. Verify adapter-owned arrows, one Tab stop per menubar and native activation with `node tools/scripts/verify-cem-menu-keyboard-poc.mjs`.


## CEM application acceptance

- [x] **Run the two-editor Save As scenario through the CEM runtime** in both
  light DOM and iframe hosts. Give editors A and B distinct drafts. From A,
  open the host File menu and invoke `file.save-as`. Move focus to B and edit
  it while A’s nonmodal form stays open. Exercise these cases in each host.
  [Command design and verification](../../packages/cem-components/docs/command.md#implementation-and-verification)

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
  [Per-message language and formatting](../../packages/cem-components/docs/localization.md#per-message-language-and-formatting)

- [x] **Preserve the integer in mixed-locale command speech.** The desktop
  command adapter uses the same count in both presentations. It renders
  `Open 1.234 files` and exposes `Open 1,234 files` with `lang=en`.
  Firefox with Orca and eSpeak NG announced “one thousand two hundred and
  thirty-four” and returned to the French voice at “Fichier”. Browser
  assertions cover both presentations in Chromium and Firefox in light DOM
  and iframes. [Message formatting](../../packages/cem-components/docs/localization.md#per-message-language-and-formatting)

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

- [x] **Verify general virtual-application isolation and lifecycle.** Exercise the guarded
  storage, URL and provider APIs in light DOM and iframe hosts against the `embed-page`
  behavioral reference. Cover named grants, read-only and concurrent shared writes,
  lifecycle fences, portable save/load/clone and physical offload. The two-editor Save As
  scenario above covers a narrower path. [Application acceptance](../../packages/cem-components/docs/application.md#acceptance-and-limits)

  - [x] Verify private draft keys and per-app navigation in Chromium and Firefox, in light DOM
    and same-origin iframe hosts. The [browser check](../../packages/cem-elements/tests/application-isolation.mjs)
    exercises the application storage service before any element is registered, including
    separate local/session values and refusal of a detached app’s write. An app service and
    a declarative control see each other’s writes. Two editors with the same container-local
    ID retain separate drafts and URLs. Reopening in the other host type in reverse order
    restores each draft. A live cross-tab reader sees only its partition’s update.
    Run `nx run cem-elements:test:application-isolation`.
  - [x] Verify durable named shared stores at the `cem-application` boundary in Chromium
    and Firefox, in light DOM and same-origin iframe hosts. The [browser check](../../packages/cem-elements/tests/application-shared-stores.mjs)
    exercises whole-store and key-limited read/write and read-only grants. Editors in one
    host and across tabs race on an expected version. One write commits and one conflicts.
    It also checks unconditional writes, clear and deletion ordering, and a downgrade
    while a write is queued. Run `nx run cem-elements:test:application-isolation`.
  - [x] Verify session-scoped named stores in Chromium and Firefox in light DOM and
    same-origin iframe hosts. The [browser check](../../packages/cem-elements/tests/application-shared-stores.mjs)
    reloads two tabs and reissues their grants. Each recovers its own values and versions.
    A fresh tab starts empty. An opener-created tab can clear its initial copy independently.
    The check also covers competing writers, a read-only recipient and a durable store
    with the same owner and ID. Run `nx run cem-elements:test:application-isolation`.
  - [x] Verify write-only named-store grants in Chromium and Firefox, in light DOM and
    same-origin iframes. For durable and session stores, the [browser check](../../packages/cem-elements/tests/application-shared-stores.mjs)
    compares the writer’s completion for inserts, overwrites, removals and no-ops while
    a separately granted reader checks the values and versions. Reads, enumeration, clear
    and mutations with a version token are refused. Run `nx run cem-elements:test:application-isolation`.
    [Unit checks for early denial and provider error privacy](../../packages/cem-elements/src/lib/internal/runtime-support/shared-store.spec.ts)
  - [x] Verify named-store subscriptions in Chromium and Firefox in light DOM and
    same-origin iframe hosts. The [browser check](../../packages/cem-elements/tests/named-store-subscriptions.mjs)
    covers opt-in grants, filtered keys and clears, durable cross-tab commit order,
    session-only delivery and suppression of writer-self and no-op events. It revokes
    a grant during delivery, replaces a live grant and checks unsubscribe. It also
    exercises version 1 store migration, recovery beyond the journal window and a native
    session clear. Run `nx run cem-elements:test:application-isolation`.
  - [x] Verify private session storage at the `cem-application` boundary in Chromium
    and Firefox, in light DOM and same-origin iframe hosts. The [browser check](../../packages/cem-elements/tests/private-session-storage.mjs)
    reloads two tabs with same-ID editors mounted in reverse order. Each editor recovers
    its own draft. It also checks opener-copy independence, iframe-only reload and refusal
    of old and new bindings when the page session provider is unavailable.
    Run `nx run cem-elements:test:application-isolation`.
  - [x] Exercise the [browser policy demo](../../examples/web/cem-application/index.html) and
    its [browser checks](../../packages/cem-elements/tests/application-browser-policy.mjs)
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
    [Data API requirements](../cem-application-api-firewall-design.md#cookies-storage-and-other-apis)
  - [x] Verify additional IndexedDB rights. Index scans and counts check both the
    index grant and underlying primary-key read rights. Browser checks cover revocation,
    uniqueness privacy, schema mismatch and denial of upgrade and database deletion by
    application handles in Chromium and Firefox in light DOM and same-origin iframes.
  - [x] Validate declarative command access to application APIs and storage. The
    [CEM-ML fixture](../../packages/cem-elements/tests/application-data-commands.cem)
    compiles to XML and runs through native form submission. Browser checks cover typed
    parameters, private and shared providers, policy intersection, unsupported operations,
    nested app isolation, revocation, and status-only results in Chromium and Firefox.
    Run `nx run cem-elements:test:two-editor-save-as`.
  - [x] Verify trusted-host IndexedDB maintenance. The browser checks exercise cross-tab
    grant fencing, additive native versionchange, rollback on schema removal, blocked
    deletion and prevention of recreation by retired grants. Verified in Chromium and
    Firefox in light DOM and same-origin iframes with
    `nx run cem-elements:test:application-isolation`.
    [IndexedDB maintenance design](../cem-application-api-firewall-design.md#cookies-storage-and-other-apis)
  - [x] Inventory CEM network entry points and fence direct browser loads in runtime
    render plans, native patches and stylesheet publication. Verify zero endpoint hits
    from denied images, responsive sources, frames, hints, scripts, refresh, form
    submission and CSS resource syntax, and retain the transport revocation checks.
    Verified in Chromium and Firefox in light DOM and same-origin iframes with
    `nx run cem-elements:test:application-network`.
    [Network entry point inventory](../cem-application-api-firewall-design.md#network-entry-point-inventory)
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
    [Network entry point inventory](../cem-application-api-firewall-design.md#network-entry-point-inventory)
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
    [Grant contract](../cem-application-api-firewall-design.md#cross-origin-provider-grant-contract)
  - [x] Verify ancestor stop fences. A container pause retires descendants' command
    routes, browser service handles, subscriptions and network leases. The fixture
    covers late command and HTTP replies, WebSocket closure, IndexedDB rollback,
    a child that stays independently paused, and a current-epoch locale barrier
    before fresh access. Verified in Chromium and Firefox in light DOM and
    same-origin iframes with `nx run cem-elements:test:application-isolation`.
    [Stop and resume contract](../../packages/cem-components/docs/application.md#ancestor-stops-for-guarded-services)
  - [x] Verify portable application save/load/clone for selected private drafts and
    the logical URL. Cover native artifact validation, in-place load, fresh
    restoration after close and reload, clone identity and storage, rollback,
    unsettled effects and retired handles/routes. Run
    `nx run cem-elements:test:application-isolation` in Chromium and Firefox in light
    DOM and same-origin iframes.
    [Portable application state](../../packages/cem-components/docs/application.md#portable-private-state-in-the-application-manager)
  - [x] Verify physical offload for a leaf application on a shared runtime.
    Require a current checkpoint for every live CEM owner and an acknowledged
    surviving-host copy before release. The fixture covers omitted owners,
    unsettled effects, stale edits, handoff refusal, sibling commands and rendering,
    and restore with complete owner coverage and current grants. It repeats offload
    after restore. Verified in Chromium and Firefox in light DOM and same-origin
    iframes with `nx run cem-elements:test:application-isolation`.
    [Shared-runtime offload](../../packages/cem-components/docs/application.md#application-offload-on-a-shared-runtime)
  - The two-editor Save As gate also covers grant revocation and receipts after editor
    replacement.
    [Implementation order](../../packages/cem-components/docs/application.md#missing-capabilities-and-implementation-order)

- [x] **Restore provider-backed controls across DOM recreation.** Restore a scalar
  edit while fresh grants reload HTTP and text storage data. Cover narrowed
  HTTP access, retired handles, live storage updates and zero replay of
  commands, writes, or input events. A real new edit can write under the
  current grant. Verified in Chromium and Firefox in light DOM and same-origin
  iframes with `nx run cem-elements:test:application-isolation`.
  [Recreating provider-backed controls](../../packages/cem-components/docs/application.md#recreating-provider-backed-controls)

- [x] **Offload and restore a nested application tree.** Require a current
  checkpoint and settled effects for every registered app. The fixture rejects
  omitted descendants, unregistered children, and edits made during host
  handoff. It verifies rollback after a grandchild write fails, complete
  draft restoration, a child that stays paused, and new command and storage
  grants without replay. Unrelated apps keep running. Verified in Chromium and
  Firefox with light DOM and nested same-origin iframes using
  `nx run cem-elements:test:application-isolation`.
  [Atomic tree offload and restore](../../packages/cem-components/docs/application.md#atomic-tree-offload-and-restore)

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
  [Message and binding design](../../packages/cem-components/docs/localization.md#version-1-message-catalogs-and-text-binding)

- [x] **Connect localized resource publication to general command and shortcut dispatch.**
  The browser fixture adopts a canonical server-rendered control, publishes
  catalog text to command controls and an edited nonmodal form, and installs the
  winning shortcut profile. It covers initial hydration and resumed-epoch
  dispatch fences, supersession, owner retirement, revocation, restoration and
  failed restoration. No deferred key, click, submit or stale accelerator
  callback is replayed. Verified in Chromium and Firefox in light DOM and
  same-origin iframes with `nx run cem-elements:test:two-editor-save-as`.
  [Locale publication and command dispatch](../../packages/cem-components/docs/localization.md#locale-publication-and-command-dispatch)


### Resource-backed command verification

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


### Native-surface delivery follow-ups

- [x] Verify both pinned [ARIA profiles](../cem-element-aria-reference-profile.md)
      with Chromium and Firefox plus Orca on Linux. The 24 headed cases cover
      both modes, authored target orders and repetitions, and both invalid
      states. Chromium's AT-SPI bridge removed repeats and Firefox preserved
      them. Firefox exposed the error relation in both states. Orca announced
      errors only while invalid, with variable order for distinct messages.
      Separate details-target navigation remains unverified. The DOM kept the
      ordered draft sequences and the draft stays opt-in.
      [Browser and Orca evidence](../archive/aria-atspi-orca-2026-12-01.md)

- [x] Verify both pinned ARIA profiles with Edge and Firefox plus NVDA on
      Windows. The 24 headed cases cover worker and fallback, both invalid
      states and the two Draft target orders. Edge dropped repeated relations
      and Firefox preserved them. NVDA's details cycle followed the exposed
      targets and its focus announcement read the first error only while
      invalid. Native and literal controls matched.
      [Windows and NVDA evidence](../archive/aria-ia2-nvda-2026-12-01.md)


## Autocomplete and suggestions design for CEM inputs

- [x] Verify desktop native datalist picker selection and filtering in headed
      Chromium and Firefox with both field providers and a plain native input.
      Clicking the visible One option from a blank numeric or text field yielded
      value and FormData `1`. Both browsers matched their plain-input baseline
      at `1`. Source withdrawal preserved the value and ordinary editing.
      See the [desktop acceptance record](../../packages/cem-components/docs/suggestions-acceptance.md#desktop-native-picker-acceptance-2026-12-01)
      for browser versions, picker captures and native validation coverage.


## Deferred Roadmap Work

- [x] Verify native graph-converter parity before expanding bootstrap conversion
      stages. YAML-to-generic-CEM resolves through the YAML package and uses the
      standalone typed data importer and CEM writer. XML-to-DOM uses the literal
      XML importer and publishes the canonical binary or a DOM JSON view.
      The [CLI parity fixture](../../packages/cem_ml_cli/tests/graph_converter_parity.rs)
      checks byte-identical CEM and DOM binary output, equivalent DOM JSON,
      namespaces and XML node kinds, schema-only converter targets, and refusal
      without overwriting prior output for invalid sources. The
      [bootstrap CLI suite](../../packages/cem_ml_cli/tests/project_bootstrap.rs)
      also verifies the XML-to-native-template preset with original and
      relocated sources and the planned multi-input pipeline.

The Edge/SSR host fixtures belong to Phase 3.5 after the browser substrate is
stable. Moving `@epa-wg/custom-element` into the monorepo and deciding final
legacy XSLT preservation belong to Phase 3.6. Swift/Xcode plus Kotlin/Compose
compile gates remain Phase 8. Live Figma UI Kit and prototype work is deferred
until final [Phases 10 and 11](../../roadmap.md#phase-10---figma-ui-kit). Their
checklists live only in the roadmap. Finish and verify `cem-elements` and the
declarative `cem-components` migration first, then the remaining non-Figma phases
through Phase 9 release governance.

- [x] Implement and verify config-driven whole-page DCE CLI compilation for
      HTML, explicit CEM-ML pages and opted-in `.cem.md`. A graph can select the
      packaged `builtin:cem-elements/ssr-page.cemt` without a checkout path.
      The [native CLI fixture](../../packages/cem_ml_cli/tests/ssr_cli.rs)
      covers mixed-profile fan-out, independent source/page/output identities,
      deterministic HTML across output roots, report and source-map sidecars,
      and atomic refusal. The
      [Node browser fixture](../../packages/cem_ql/tests/verify-ssr-config-hydration.mjs)
      checks Chromium and Firefox against a client-first render for all three
      source profiles. Matching output retains the article and canonical island
      without rerendering. A tampered range keeps its nodes and refusal marker.

- [x] Admit scoped module maps and external CEMT imports for passive inline declarations
      in the [whole-page SSR profile](../cem-ml-cli-ssr-design.md). The
      [CLI and browser fixture](../../packages/cem_ql/tests/verify-ssr-template-modules.mjs)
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
      See the [participant contract](../cem-ml-cli-ssr-design.md#73-component-ssr-participants).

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
      The [participant fixture](../../packages/cem_ql/tests/verify-ssr-demo-participant.mjs)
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
      for an SSR page. The [browser fixture](../../packages/cem_ql/tests/verify-ssr-hex-grid.mjs)
      covers allowed and refused grants, light DOM and same-origin iframes
      in Chromium and Firefox, and shared declarations and exact image
      resolution grants in the nine-example client gallery.

- [x] Finish native SSR and hydration of the full hex-grid gallery. The
      [browser fixture](../../packages/cem_ql/tests/verify-ssr-hex-grid.mjs)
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
The [SSR completion index](../archive/todo-completed-index-2026-11-09.md#ssr)
links the corresponding design and verification records.


## Surface demo-gap repair and boundary review

- [x] Verify demo-owned surface gaps with all 1,008 full-theme geometry
  conditions and 33,432 target observations. All 2,100 closed non-link conflict
  observations clear; 756 inline-link candidates remain. All 9,744 compared
  super-compact control heights are unchanged and all 336 conditions keep zero
  floors. An inherited 20px group-gap override passes 144 conditions/layouts.
- [x] Capture the dialog body/close boundary without changing canonical layout.
  Named template bodies bypass the eager body's margin wrapper. All 144 Light
  pointer and 144 spacing conditions pass; 16 open close-button candidates remain.
  Supplemental tooltips are preserved. The declarative gate passes. Canonical
  ownership remains an explicit decision in the active TODO; see the
  [review](../../packages/cem-components/docs/surface-gap-review.md).


## Canonical dialog body/close boundary

- [x] Apply the approved canonical spacing ownership to eager and template
  bodies in both dialog tags. The close root owns the inherited related-gap margin;
  direct-child materialization, projection, hidden behavior and native lifecycle
  remain intact. No runtime JavaScript, new tokens or minimum-size policy changed.
- [x] Add the failing-before/passing-after colocated boundary regression. All 23
  dialog/materialization stories pass, including 216 combinations of body modes,
  presentations, densities and generated/native/provider close roots. The full
  component build and its architecture/style/catalog/state gates pass.
- [x] Complete all 1,008 pointer and 1,008 spacing conditions. All 672 open-dialog
  observations clear spacing conflicts; all 560 compared super-compact open-target
  heights remain unchanged. All 336 tooltip bounds and 35,112 control restorations
  pass. Inline-link candidates remain separate. See the
  [canonical spacing evaluation](../../packages/cem-components/docs/canonical-dialog-spacing-evaluation.md).

## Collection spacing/pointer fixture checkpoint

- [x] Register fieldset, list and suggestions property/gallery spacing and native
  pointer probes, including open-state observations, form value/reset and native
  list selection. Repair readiness for button-free galleries. Pilot findings and
  the pending table layout decision are recorded in the
  [collection evaluation](../../packages/cem-components/docs/collection-spacing-pointer-evaluation.md).
  Full matrix acceptance was left active at that checkpoint and is completed below.

## Collection table wrapping and full matrices

- [x] Apply approved emergency wrapping to five documentation tables using the
  shared `.demo-table` class. Preserve native table structure, supplemental
  tooltips and canonical component/theme sizing.
- [x] Calibrate intentionally visually hidden status text separately from visible
  clipping. Nested hidden announcements are recognized; clipped visible statuses
  and small clipped text remain failures. The original 120-condition reflow
  regression passes in Chromium and Firefox.
- [x] Complete and audit both 1,008-condition matrices, including 840 open states
  per matrix and all 30,912 control restorations. All 244 comparable pre-repair
  super-compact control heights remain unchanged; all 336 super-compact conditions
  per matrix retain zero canonical floors. Dedicated geometry reaches 32 pages;
  remaining demo gaps, inline links and canonical rows stay active in the TODO.
  See the [collection acceptance](../../packages/cem-components/docs/collection-spacing-pointer-evaluation.md).
