# Checking Priority revisions when the list consumes a value

**The guarded lists had zero dense selection rollbacks in 216 sequences.**
The observation control recorded 55 rollbacks in 52 of its 216 sequences.
The guard passed all 168 rapid sequences. Ten controlled sequences still
missed the fourth touch while native preparation awaited chooser work.
PS-01 remains open. No production code, density, selection handling,
supplemental tooltip or batching policy changed.

## What the probe checks

The [previous trace](priority-dense-rollback.md) showed how a scalar
attribute can be current when written and stale by the time the list reads
it. The [probe](../../../tools/cem-components/priority-scalar-revision.mjs)
records the owner event revision at each accepted value write to either
retained Priority list. Both arms run the same instrumented copy of
`synchronizeModel`, served in memory on a disposable page.

In the guard arm, a list ignores the scalar only if the recorded write
matches the attribute, the owner has since captured a newer revision and
the current owner value differs. The list retains its last consumed
authored value and live selection. The render continues. An older record
whose value agrees with the latest choice remains valid. Joining a queued
request does not change the recorded publication revision.

The probe checks the registered hosts and owner, excludes explicit
requests, typed inputs, forms, initialization and payload or mode changes,
and observes the actual consumed value after model synchronization. It
uses the [earlier guarded fixture](priority-selection-only.md), including
its known owner, retained rows, entry and return hooks and queued pair
task. It does not establish a general binding or lifetime contract.
The revision is sampled at the accepted DOM write. A production design
would also need provenance from the producing render, identity across
replacement and a policy for owner changes outside event capture.

## Comparison

Chromium touch emulation at 320 CSS pixels used the same built dependencies
and the Priority gallery at `a411b74f`. Each column counts complete
sequences, including delivery, publications, focus, selection agreement,
native entry and return, task completion and any transient dense rollback.

| Sequence | Observe passes | Guard passes |
| --- | ---: | ---: |
| Rapid, no hold | 146/168 | 168/168 |
| Normal consumed before the modal edit | 9/12 | 12/12 |
| Normal released after close and the Low pair task | 1/12 | 11/12 |
| High edit joins the held dense request | 0/12 | 7/12 |
| Return to Normal joins the held dense request | 4/12 | 8/12 |
| **Total** | **160/216** | **206/216** |

- **Late consumption.** In the control Low reverted to Normal 11 times.
  Seven were still wrong at pointerdown and six at click. One control
  already had a fresh Low attribute when it read the value. The guard
  rejected all 12 stale Normal reads in this schedule.
- **Joined requests.** The original request stayed queued while the
  reverse edit advanced the input epoch and render token. Every guarded
  reverse edit published. For the 12 returns to Normal, seven reads found
  an older Normal publication that agreed with the current owner and was
  accepted. Five found a superseded Low and ignored it. This comparison
  distinguishes an intentional return from a late echo.
- **Scope.** Across the guard runs 336 reads met the stale condition.
  Only 66 differed from the previously consumed scalar, so the number of
  skipped reads is not a count of prevented rollbacks. All 853 queued
  pair tasks ended in agreement. All 435 child waits completed, including
  extra preparations after missed presses. No participant diagnostics
  were recorded.

## Remaining misses

In all ten guarded failures the fourth press arrived during a chooser
wait. Seven requests came from `data-cem-template-artifact-id` and
`data-cem-data-revision` alone. Three also contained `value`. One miss
occurred in the late schedule, five after joining High and four after
returning to Normal. The controlled schedules deliberately shift render
order. Counts from concurrent headless browsers are timing evidence,
not estimates of failure rates or proof the guard caused the misses.

**Next, trace which changes actually require a chooser render.** Compare
the retained payload, value, rendered output and pending work for metadata
alone versus metadata with a value. Keep the native wait, real child
changes and queued pair updates intact. Stop before suppressing mutation
work or adopting the probe in production. Firefox focus remains separate.

## Independent checks

Chromium and Firefox each followed direct owner changes through High,
Normal, Low and Normal without a pair task or emitted input. A silent
setter changed the original to High and an explicit `value-request`
reapplied Normal. The unpaired Reviewer select followed Ada → Grace → Ada.
These stationary examples cover ordinary author changes without a
concurrent edit.

All four Light and emulated forced-color readiness runs passed. A real
held label change kept the launcher busy and focused until native
preparation completed. The selected High screenshots matched the earlier
samples byte for byte. All 73 focused regression tests passed across
batching, native surfaces, native selection, select, dialog and tooltip.
Nx flagged two cached prerequisite builds as flaky.

## Reproduction and retained evidence

Run with built dependencies. Each timing invocation saves 24 rows and
exits nonzero if any row fails. Use fresh directories and continue
through failing profiles.

```sh
probe=tools/cem-components/priority-chooser-probe.mjs
out=$(mktemp -d)
for arm in observe guard
do
  for mode in dense-order dense-joined
  do
    node "$probe" "$out/$mode-$arm" chromium 320 coarse a411b74f --ps01="$mode" --scalar="$arm"
  done
  for i in 1 2 3 4 5 6 7
  do
    node "$probe" "$out/rapid-$i-$arm" chromium 320 coarse a411b74f --ps01=dense-reopen --scalar="$arm"
  done
done
for browser in chromium firefox
do
  node "$probe" "$out/contract-$browser" "$browser" 320 coarse a411b74f --ps01=scalar-contract --scalar=guard
  node "$probe" "$out/views-$browser" "$browser" 320 fine a411b74f --ps01=selection-views --scalar=guard
done
```

Local evidence in `dist/reports/priority-scalar-revision-01/` uses
`matched-*-dense-order-*`, `join-check-*`, `matched-*-dense-reopen-*`
and `rapid-*` for the table. Replay matched all 432 comparison verdicts
and 3,348 earlier ones. The three pilots and both initial
`matched-*-dense-joined-*` runs remain separate. The initial observation
arm stopped on row 12 when the fourth edit superseded the third before
release. The request did join. The revised classifier records the missed
schedule as a failure and completes the batch. One such failure remains
in the completed observation arm. Preserve these runs and all previous
raw failures.
