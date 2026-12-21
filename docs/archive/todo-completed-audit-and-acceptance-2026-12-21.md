# Completed audit and acceptance checklist — 2026-12-21

These 59 completed tasks and their verification notes come from the
[active checklist](../todo.md). The recorded failures remain evidence
for the open acceptance work.

## Autocomplete forced colors

- [x] Fixture verified [autocomplete forced-color behavior](../../packages/cem-components/docs/autocomplete-forced-contrast.md)
  in 32 profiles. Browser-only samples reproduced Firefox's 2.94:1 pair
  and Chromium's solid text blocks. The isolated candidate preserved
  all 288 paired option geometries, native selection and commit behavior.
- [x] Adopt the select forced-active treatment for enabled active and
  hovered autocomplete options, including formatted labels.
- [x] Fixture verified [compiled autocomplete paint](../../packages/cem-components/docs/autocomplete-forced-contrast.md#compiled-verification)
  in 32 Firefox and Chromium profiles. All 80 highlighted text runs
  remained visible. The D0 pair inherited overrides, rich labels respected
  explicit overrides, and disabled and selected-only rows kept automatic
  adjustment. All 288 paired geometries and outlines matched, including
  super-compact. Native selection and 48 focused tests passed. Preserve
  the original failures and verify physical palettes separately.

## Priority chooser

- [x] Pilot [larger Priority choices](../../packages/cem-components/docs/priority-chooser-pilot.md)
  on the select property page. The nested normal-density boundary kept
  the original listbox at page density. No shared changes or exceptions.
- [x] Fixture verified keyboard synchronization, Escape, Done, return focus
  and 68 settled profiles including pointer, text-spacing and forced-color
  checks. All 204 original option dimensions matched. Preserve the 192
  spacing candidates and the initial Firefox selected-state failure.
- [x] Fixture recorded 24 stale first-frame selections on immediate opening
  separately from the settled checks. Both engines eventually caught up.
- [x] Fixture reproduced [rapid second Priority losses](../../packages/cem-components/docs/priority-second-edits.md#shipped-pilot)
  on 36/36 mouse and emulated-touch returns to the starting value. All
  36 rapid third choices and 72 synchronized sequences passed.
- [x] Fixture confirmed 4/4 rapid Home/End returns lost despite trusted
  key delivery. Four rapid third choices and eight synchronized cases passed.
- [x] Fixture evaluated [demo-owned synchronization](../../packages/cem-components/docs/priority-second-edits.md#demo-owned-alternatives).
  Input and revision replay still lost edits. Conditional creation missed
  all eight immediate chooser hits. Keep raw and settled evidence separate.
- [x] Fixture traced [Priority dialog preparation and owner updates](../../packages/cem-components/docs/priority-sequencing.md)
  in Chromium and Firefox. Waiting for owner, surface and child missed
  all 24 rapid mouse hits. The isolated two-way handoff preserved 56
  rapid and 56 synchronized second edits with both controls retained.
- [x] Fixture verified 64 unchanged choices without extra events. The
  live value was current in 24 first-frame samples, but the rendered
  selection remained stale in all 24. The 71 focused tests passed.
- [x] Require live, visible and ARIA selection to agree before interaction.
  Document the [paired Priority design](../cem-paired-selection-contract.md),
  including reverse edits, unchanged choices, focus and revision guards.
- [x] Review the proposed owner-scoped opt-in for an isolated probe.
- [x] Run the [PS-01 fixture](../../packages/cem-components/docs/priority-task-feasibility.md)
  with owner, dialog and child work delayed independently. Rapid input
  can arrive before the first update task. Later renders can also undo
  agreement. Keep the 44 passing wait-for-open keyboard comparisons and
  eight stationary presentation samples separate from timing failures.
- [x] Authorize an isolated test of selection updates at native entry
  and return outside the queued render.
- [x] Run the [Priority boundary fixture](../../packages/cem-components/docs/priority-modal-boundaries.md)
  with and without stale-write protection. The guarded variant passed
  211/212 rapid sequences with a settled reopen and 66/212 with immediate
  reopening. All 73 ordinary regression tests passed. Keep the eight
  stationary samples and earlier raw failures separate.
- [x] Trace [pending child work](../../packages/cem-components/docs/priority-child-work.md)
  in the immediate-reopen fixture. All 150 missed actions arrived inside
  a chooser wait. Changed choices queued 146 of those renders. Host
  mutations triggered four others. All 73 focused tests passed.
- [x] Test the [selection-only Priority fixture](../../packages/cem-components/docs/priority-selection-only.md)
  against the traced control. Immediate reopening passed 195/212 versus
  63/212. All 424 settled-reopen routes, four separate readiness checks
  and 73 focused tests passed. Keep the 12 unreached delays open.
- [x] Trace the [Chromium dense rollback](../../packages/cem-components/docs/priority-dense-rollback.md).
  The scalar model consumed an older value after the queued task. Late
  release reproduced 12/12 rollbacks and four next-press mismatches.
- [x] Test the [paired scalar revision check](../../packages/cem-components/docs/priority-scalar-revision.md)
  at consumption. No dense rollbacks in 216 guarded sequences. All
  168 rapid sequences passed. Ten controlled reopening misses remain.
- [x] Verify joined edits, equal-value returns, direct author changes,
  explicit requests, unpaired controls and four native readiness checks.
- [x] Trace the [ten remaining chooser waits](../../packages/cem-components/docs/priority-chooser-mutations.md).
  Seven metadata-only batches followed rejected writes. Two of three
  value-bearing batches advanced the consumed scalar. Keep all ten
  original misses, eight new misses and earlier failures open.
- [x] Test the [fixture-only metadata exception](../../packages/cem-components/docs/priority-metadata-exception.md)
  after stale rejection. Both browsers preserved label, payload,
  accepted-value and unrelated-control updates with native settlement.
  Keep all 32 observation and seven skip-arm misses and pilots open.
- [x] Verify [rejection and delivery boundaries](../../packages/cem-components/docs/priority-metadata-exception.md#additional-publication-boundaries)
  for separate publications, unchanged revisions, coalesced markers
  and an unconsumed value. Both browsers passed all 12 controls.
  The two pending deliveries shared one render and both lists agreed.
- [x] Test the [fixture-only processing shortcut](../../packages/cem-components/docs/priority-processing.md)
  after scalar synchronization. Chromium passed 264/264 with the
  shortcut and 257/264 with ordinary processing. Retain the seven
  misses, the pilot, the [earlier pre-task failure](../../packages/cem-components/docs/priority-metadata-exception.md#seven-remaining-presses)
  and the scheduling stop. No shared implementation is approved.
- [x] Trace the [focus move after Escape](../../packages/cem-components/docs/priority-focus.md).
  The original select's rendered hook takes focus back from the launcher.
  With the gallery runtime unchanged and a wait after Escape, focus
  moved in 12/12 Firefox checks and 12/12 Chromium checks.
- [x] Test the [fixture-only stale refocus guard](../../packages/cem-components/docs/priority-refocus.md).
  Both browsers preserved outside focus and genuine replacement.
  Keep all raw failures, including early opening and reopening,
  separate from successful returns.
- [x] Adopt the [shared select refocus guard](../../packages/cem-components/docs/priority-refocus.md#shared-runtime).
  All 76 focused tests and 24 browser controls passed, including native
  text selection, genuine replacements and dialog return. Preserve all
  raw failures and separate keyboard evidence.
- [x] Trace [rapid Priority keyboard entry](../../packages/cem-components/docs/priority-entry.md).
  All 20 Firefox and three Chromium traced misses overlapped chooser
  work for Normal. The separate settled-Normal control passed 48/48
  keyboard routes. All 144 live-value samples disagreed at native entry.
  Keep the earlier nine Firefox failures and all new raw evidence.
- [x] Compare [guarded initial entry](../../packages/cem-components/docs/priority-guarded-entry.md).
  The shortcut delivered 48/48 rapid edits and ordinary processing
  delivered 24/48. All 192 entry selections agreed. High was clipped
  by 2 CSS pixels in all 48 shortcut High cases. Six Chromium edits
  preceded task completion, including one with the shortcut.
- [x] Test the [fixture-only selected-row reveal](../../packages/cem-components/docs/priority-entry-scroll.md).
  All 96 reveal entries and 24 bottom-start controls showed the row at
  first focus. The reveal moved only the chooser. Keep all raw failures.
- [x] Isolate [native dialog page shifts](../../packages/cem-components/docs/priority-native-scroll.md).
  All 48 Home/End edits on Done moved the page. All 48 native listbox
  edits and 12 Escape-only controls kept it still. Retain the six
  historical Firefox failures and all raw timing evidence.
- [x] Compare [initial Priority focus targets](../../packages/cem-components/docs/priority-initial-focus.md)
  in the fixture. Rapid ordinary delivery was 19/24 unchanged, 18/24
  on Done and 11/24 with direct listbox focus. Retain all 27 failed
  sequences, partial runs and the separate page-load timeout.
- [x] Test [rapid second choices and returns to Normal](../../packages/cem-components/docs/priority-keyboard-changes.md)
  and replay the saved profiles. Keep delivery, publications, close
  markers and settlement separate. Preserve all raw failures.
- [x] Test [consecutive edits in the open Priority chooser](../../packages/cem-components/docs/priority-consecutive.md).
  Compare relative arrows with absolute Home/End, trace each actual
  target and replay the three-key results separately from two-key runs.
- [x] Isolate [marker lag and clipping in the shipped chooser](../../packages/cem-components/docs/priority-open-chooser.md).
  Replay rapid, page and ordered controls separately. The 288 comparison
  sequences converged after ordered settlement. Keep all earlier failures.
- [x] Trace [temporary chooser rollback and recovery](../../packages/cem-components/docs/priority-chooser-writes.md)
  across owner, dialog and chooser. Keep the 62 traced rollbacks
  separate from the earlier 58 observed at Escape.
- [x] Test [fourth edits and same-choice presses during rollback](../../packages/cem-components/docs/priority-fourth-edit.md).
  Check actual key targets, publications and final selection. Keep the
  288 passive and 288 traced sequences separate from the 48 pilot rows.
- [x] Compare the [scalar revision guard at consumption](../../packages/cem-components/docs/priority-consumption.md)
  with the unguarded chooser. Verify current writes separately. Keep the
  576 comparison rows, 32 current controls and 48 pilot rows distinct.
- [x] Test [dense edits after Escape and Shift+Tab](../../packages/cem-components/docs/priority-dense-return.md)
  against same-choice controls. Keep the 576 comparison sequences, 96
  additional traced cases and 48 pilot rows separate.
- [x] Verify [native reopening after a successful dense edit](../../packages/cem-components/docs/priority-native-reopen.md)
  at admission, first focus and the next key. Keep 384 comparison rows,
  96 traced rows and 48 pilot rows separate.
- [x] Test [fixture-only dense revision replay](../../packages/cem-components/docs/priority-value-request.md).
  Keep the 960 comparison rows separate from the two 48-row pilots.
  Replay fixed settled reopening. Consecutive edits still need the guard.
- [x] Test [immediate reopening after a published dense edit](../../packages/cem-components/docs/priority-immediate-reopen.md).
  All 576 main openings were stale at admission and first focus.
  Keep the 48 pilots and earlier settled controls separate.
- [x] Compare [fixture-only entry reconciliation with queued dense replay](../../packages/cem-components/docs/priority-entry-replay.md).
  Keep reused documents, fresh documents and pilots separate. Retain
  late request reversals, stale original values and marker failures.
- [x] Trace [retained marker publication in the entry fixture](../../packages/cem-components/docs/priority-retained-markers.md).
  Confirmed that a return to the previous plan can omit all marker
  writes. Preserve the incomplete pilots and strict failures.
- [x] Verify [fixture-only marker correction after publication](../../packages/cem-components/docs/priority-marker-correction.md).
  Keep the 144 rapid trials separate from 48 open-dialog controls and
  48 pilots. Check rejected writes and retained node identity in both browsers.
- [x] Test [fixture-only chooser replay on the dense original](../../packages/cem-components/docs/priority-original-replay.md).
  Verify unchanged-value repairs and newer dense edits with rapid,
  one-frame and controlled checks. Keep 96 pilots and all raw failures.
- [x] Verify the [fixture-only late chooser guard](../../packages/cem-components/docs/priority-late-chooser.md).
  Trace both render tokens and payload revisions. Keep 240 immediate
  trials separate from 96 open-dialog controls and 153 prior reads.
- [x] Verify [list-only reveal on immediate reopening](../../packages/cem-components/docs/priority-reopen-scroll.md).
  Compare 96 observation and 240 reveal routes plus four bottom-start
  controls. Preserve all raw failures and previous clipping evidence.
- [x] Verify [fixture-only reconciliation of the original on close](../../packages/cem-components/docs/priority-close-reconcile.md).
  Check both native returns, immediate reverse navigation, cancelled
  closes and post-return scalar reversals. Retain the observation arm.
- [x] Test the [fixture-only dense scalar revision guard](../../packages/cem-components/docs/priority-dense-scalar.md).
  Keep 432 browser trials separate from 416 prior model reads. Retain
  the unguarded reversals, clipping and all earlier raw failures.
- [x] Test [changes and repeats after the second Escape](../../packages/cem-components/docs/priority-second-return.md).
  Retain strict failures, duplicate publication and stale marker evidence.
- [x] Replay the [four dense-to-dense reversals](../../packages/cem-components/docs/priority-dense-edit.md)
  with the fixture guard off and on. Verify the next current write and
  a controlled return to the older endpoint on the same model.
- [x] Compare the [dense edit guard with live keyboard input](../../packages/cem-components/docs/priority-dense-live.md).
  Keep observed conflicts separate from trials without a conflicting read.
- [x] Trace [original list markers](../../packages/cem-components/docs/priority-dense-markers.md)
  across both closes, retained plans, published patches and DOM mutations.
- [x] Test the [original marker correction](../../packages/cem-components/docs/priority-dense-correction.md)
  after successful current publication with no marker operations.
- [x] Test [late original patch protection](../../packages/cem-components/docs/priority-late-patch.md)
  before the next dense key, including subsequent changes and repeats.
- [x] Test [chooser correction after a silent repeat](../../packages/cem-components/docs/priority-chooser-repeat.md)
  and a dense change. Check the current publication against the dense
  capture and entry writes, then verify both lists at settlement.
- [x] Reconcile [PS-01 coverage](../../packages/cem-components/docs/priority-ps01-review.md)
  against the acceptance contract. Separate exposed failures, hidden
  chooser lag and settlement. Preserve the timing decision in the active checklist.
