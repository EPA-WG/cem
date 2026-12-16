# Priority chooser after a rejected value write

**PS-01 remains blocked.** The fixture avoided 19 chooser requests after
rejected writes. All 168 unheld sequences passed with the exception. Seven
of 96 controlled sequences still missed the intended option on reopening.
All seven involved accepted values. One press even preceded the queued
pair task. No shared runtime, component, demo or input policy changed.

## Scope

The [previous trace](priority-chooser-mutations.md) found seven marker-only
requests among ten misses. The [fixture](../../../tools/cem-components/priority-metadata-exception.mjs)
keeps both marker writes and the real observer. Both comparison arms use
the [scalar revision guard](priority-scalar-revision.md). Only the skip arm
omits a new invalidation, and only under these conditions.

- The retained Priority dialog publishes to its own chooser. Its stale
  scalar write was rejected. The observer receives exactly the unchanged
  artifact ID and a changed data revision in order. Evidence expires at
  delivery or the next microtask.
- The owner, participants and three rows remain in place. The authored
  scalar still matches the last consumed value. The original payload is
  unchanged. Forms, multiple selection, typed values and explicit requests
  are outside the experiment.

The probe checks the pending request and render token before and after
each skip. All other deliveries must still request work. The two attributes
can be visible to other declarations. This result cannot justify ignoring
them globally. Ordinary batching, the queued pair task, native readiness,
dense originals, native selection and supplemental tooltips stay intact.

## Reopening results

Chromium touch emulation at 320 CSS pixels, with the gallery at
`fcd39bc6`. Each cell counts complete passing sequences. A later click or
settled selection cannot repair an earlier missed press.

| Schedule | Observe | Skip |
| --- | ---: | ---: |
| Rapid, no hold, seven runs | 166/168 | 168/168 |
| Early and late release | 20/24 | 24/24 |
| Joined edit and return | 13/24 | 20/24 |
| Early and late repeat | 16/24 | 22/24 |
| Joined edit and return repeat | 17/24 | 23/24 |

The repeat also required a connected owner and containment of the dense
list. No participant was lost. Across these 528 sequences, there were no
dense rollbacks, queued pair failures or failed readiness waits. All 535
observation waits and 530 skip-arm waits completed. Some completed too late.

Observation recorded 29 eligible deliveries and 24 misses during marker-only
requests. The skip arm saw 19 eligible deliveries and no marker-only misses.
All 340 value-bearing deliveries in that arm still requested work. Timing
and the number of publications varied between runs. The counts do not
measure a fixed reduction in latency or guarantee rapid input delivery.

## Seven remaining presses

Every press arrived during processing of an accepted Normal write. The
previously consumed value was High. At the scalar read the chooser was
already modal and its live value, selected row and active descendant
matched the owner. The [mutation report](../../../tools/cem-components/priority-chooser-mutation-report.mjs)
links each wait to one request. Row numbers are one-based within each run.

| Skip run | Row | Schedule | Scalar read | Press reached | ms until ready |
| --- | ---: | --- | --- | --- | ---: |
| Joined | 13 | Joined | Consumed Normal | Original | 72.4 |
| Joined | 16 | Return | Consumed Normal | Launcher | 44.7 |
| Joined | 19 | Joined | Consumed Normal | Original | 20.1 |
| Joined | 22 | Return | Consumed Normal | Launcher | 8.2 |
| Order repeat | 16 | Late | Kept High | Original | 26.4 |
| Order repeat | 20 | Late | Kept High | Original | 48.3 |
| Joined repeat | 2 | Return | Kept High | Launcher | 36.3 |

Four reads advanced the stored value. In three, Low had already superseded
Normal and the guard retained High. Suppressing the entire value-bearing
request would bypass that distinction. Row 22 later delivered a click and
still failed the press check.

In joined row 13 the owner was High and the chooser still showed Low at
pointerdown. The queued task began 10.9 ms after the press, finished at
11.6 ms and native opening followed at 73.0 ms. Even removing the processing
wait cannot establish readiness at that press under the recorded ordering.
Keep the [scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
in force. Do not bypass native preparation or force an earlier flush.

## Controls and retention

All eight boundary cases passed in Chromium and Firefox. They cover owner
publication, an eligible rejection, unrelated markers, an accepted equal
write, an independent Reviewer update, a held label change, an option text
edit and another marker delivery after the payload changed. Synthetic
batches are confined to these controls. A second eligible delivery left
the held label request intact. The launcher stayed focused and busy, the
dialog waited, the new accessible label appeared and Escape returned focus.
The separate Light and forced-color readiness samples passed in both
browsers. They are stationary checks. Firefox rapid focus remains open.

Local evidence is in `dist/reports/priority-metadata-exception-01/`.
Keep the three timing pilots (72 sequences) and preliminary seven-case
controls separate. Replay matched all 600 new timing verdicts and 3,852
earlier verdicts. All failures remain recorded. The six focused suites
passed 73 tests. Nx flagged cached prerequisites `@epa-wg/cem-ml:build`
and `cem_ql:build:wasm` as flaky.

## Additional publication boundaries

The expanded `metadata-contract` run passed **12/12 controls in each of
Chromium and Firefox** at 320 CSS pixels with fine input. Four additional
cases check when the exception must leave the ordinary request in place.

| Delivery after stale rejection | Observed behavior in both browsers |
| --- | --- |
| Markers in a separate publication in the same turn | The earlier rejection did not authorize a skip. |
| Same revision written again | Both marker records arrived and triggered a request. |
| Two publications delivered together | All four marker records reached one ordinary request. |
| Accepted Normal pending, then stale Low rejected | Two deliveries shared one queued request and produced one applied commit. |

In the last case a fixture observer publishes the second batch before
the scheduled render. The attribute already says Normal while the chooser
last consumed High. Both lists finish on Normal, including the live value,
selected values, selected option, active row and active descendant.

The [fixture](../../../tools/cem-components/priority-metadata-exception.mjs)
keeps these controls separate from timing runs. Local reports are under
`dist/reports/priority-metadata-boundaries-01/verified-*` using the gallery
at `5ea63ff7`. Rechecking the saved 600 timing traces preserved all 56
failed sequences, including 17 pilot failures. No rapid result was replaced.

## Next decision

Decide whether to test a fixture-only shortcut **after** real scalar
synchronization, before submitting unchanged chooser output for processing.
Require agreement with the current owner and retain real label, payload
and unrelated updates. Keep the queued task and native waits. Score presses
that outrun the task separately and keep them failing. This would measure
the cost of processing after consumption. It cannot authorize a scheduling
change or production adoption.

## Reproduction

With built dependencies, use fresh directories. Failed timing runs save
the rows and exit nonzero. Collect the remaining profiles independently.
Repeat `dense-reopen` six more times and the other timing modes once more
per arm in fresh directories for the comparison above.

```sh
out=$(mktemp -d)
probe=tools/cem-components/priority-chooser-probe.mjs
for arm in observe skip
do
  for mode in dense-reopen dense-order dense-joined
  do
    node "$probe" "$out/$mode-$arm" chromium 320 coarse fcd39bc6 --ps01="$mode" --scalar=guard --metadata="$arm"
  done
done
node tools/cem-components/priority-chooser-mutation-report.mjs "$out"/dense-order-*/ps01.json "$out"/dense-joined-*/ps01.json
for browser in chromium firefox
do
  for mode in metadata-contract selection-views
  do
    node "$probe" "$out/$browser-$mode" "$browser" 320 fine fcd39bc6 --ps01="$mode" --scalar=guard --metadata=skip
  done
done
```
