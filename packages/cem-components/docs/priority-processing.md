# Priority chooser processing after scalar synchronization

**The fixture passed 264/264 Chromium touch sequences with the shortcut
and 257/264 with ordinary processing.** Seven observation presses arrived
during a wait for a chooser update. The shortcut preserved the queued
pair task and native readiness. PS-01 remains open because earlier input
can still outrun that task. The [shared focus repair](priority-refocus.md#shared-runtime)
addresses the separate late select focus call.

## Comparison

The [probe](../../../tools/cem-components/priority-processing.mjs) uses the
Priority gallery at `4e79a9cf`, Chromium touch emulation at 320 CSS pixels
and identical built dependencies. Both arms use the [scalar guard](priority-scalar-revision.md)
and the [metadata exception](priority-metadata-exception.md). No production
code, dense control, selection behavior or supplemental tooltip changed.

| Schedule | Ordinary processing | Shortcut |
| --- | ---: | ---: |
| Rapid, no hold, seven runs | 168/168 | 168/168 |
| Early release | 24/24 | 24/24 |
| Late release | 24/24 | 24/24 |
| Joined edit | 19/24 | 24/24 |
| Return to the earlier value | 22/24 | 24/24 |

The controlled schedules ran twice. Ordinary processing missed one
press in the first run and six in the second. All seven involved an
accepted Low publication. Five advanced the stored scalar from Normal
to Low. In two, a later edit had superseded Low, so the guard retained
Normal. Three presses preceded submission and four arrived during
processing. The remaining wait ranged from 17.4 to 38.5 ms. Both press
and click missed in every case. Timing varies across runs.

The shortcut arm recorded 359 eligible updates, including two superseded
reads. All 359 reached the normal completion hook without a processing
submission or DOM commit. All 1,056 captured edits completed their queued
pair updates and all 528 native child waits settled. The observation arm
recorded 362 submissions and commits, 1,049 captures and 530 completed
waits. Neither arm recorded dense rollback, node loss, a stale first
opening frame or a diagnostic.

## What the fixture skips

The real queued render still prepares the chooser, runs the capability's
scalar synchronization and creates the snapshot. During a traced sequence
the fixture considers only the retained Priority chooser and requires all
of the following.

- One request from a dialog publication writes an accepted value, the
  unchanged artifact ID and a changed data revision. Mixed requests fall
  back to ordinary rendering.
- The real scalar result agrees with the revision check. A superseded
  read retains its previous authored value. The current live selection
  must agree with the owner in either case.
- The original payload and other host attributes are unchanged. No slice
  changes during synchronization. The three retained plain options agree
  with the snapshot, live index and values, selected and active rows and
  active descendant. Forms, multiple selection, explicit requests and
  disabled or readonly controls are outside this test.

For an eligible snapshot the skip arm returns success at
`renderRetainedUpdate`. The [runtime](../../cem-elements/src/lib/cem-elements.ts)
still owns the promise, token check, rendered hook, form checks and native
settlement. This measures the whole retained update, including stylesheet
preparation, processing and publication. It does not isolate worker latency.
No new retained render plan or checkpoint publication is created by a skip.
The fixture cannot establish safety for changing styles, resources,
checkpoints, other declarations or replacement nodes.

## Controls

Chromium and Firefox run the [12 publication controls](priority-metadata-exception.md#additional-publication-boundaries)
in both arms. They require ordinary submissions and applied commits for
real label, payload and mixed updates. Separate Light and forced-color
keyboard checks verify selected High and focus return. A held label
change on the same chooser keeps the launcher busy and focused until the
real update settles. The updated accessible name must appear on opening.

The superseded-value control starts at Low, holds the accepted High
publication before consumption and selects Normal. It releases High after
the queued pair task. The guard retains Low as the prior authored value
while Normal is already selected. Normal is then consumed, remains selected
after Escape and is visible on the original.

## Scheduling limit and next step

The new check scores a reopening press before the reverse edit's queued
task finishes as a separate failure, even when modal admission already
reconciled the rows. Neither arm encountered it in these 528 sequences.
Replay preserved the original 600 metadata verdicts, including all 56
failures. Four earlier presses preceded task completion. Three missed
the chooser, including [joined row 13](priority-metadata-exception.md#seven-remaining-presses).
Observation joined row 14 reached the chooser 0.4 ms before task completion.
Keep its original passing delivery verdict separate from the timing finding.

Keep the [scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
and all earlier failures open. The [follow-up trace](priority-focus.md)
isolated the separate focus loss between Escape and Shift+Tab in both
browsers. Focus, batching and native admission remain unchanged.

## Reproduction

Run with built dependencies in fresh directories. The timing runner writes
all rows before failing a profile. Collect the other profiles independently.
Repeat `dense-reopen` six more times and each controlled timing profile
once more per arm in new directories.

```sh
out=$(mktemp -d)
probe=tools/cem-components/priority-chooser-probe.mjs
for arm in observe skip
do
  for mode in dense-order dense-joined dense-reopen
  do
    node "$probe" "$out/$mode-$arm" chromium 320 coarse 4e79a9cf --ps01="$mode" --scalar=guard --metadata=skip --processing="$arm"
  done
  for engine in chromium firefox
  do
    for mode in metadata-contract selection-views processing-contract
    do
      node "$probe" "$out/$engine-$mode-$arm" "$engine" 320 fine 4e79a9cf --ps01="$mode" --scalar=guard --metadata=skip --processing="$arm"
    done
  done
done
```

Local reports are under `dist/reports/priority-processing-01/`. Use
`matched-*`, `repeat-*`, `rapid*-*`, `misses.jsonl` and `controls-*`.
Keep the preliminary `stale-*` checks and pilot separate. The pilot
mistook later native stylesheet settlement for a processing submission.
Its 24 raw failures remain recorded. The corrected check distinguishes
submission and commit from later settlement. All 528 comparison verdicts
matched on replay. Six focused regression suites passed all 73 tests.
Nx flagged the cached `@epa-wg/cem-ml:build` and `cem_ql:build:wasm`
prerequisites as flaky.
