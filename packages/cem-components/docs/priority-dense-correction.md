# Correcting original Priority markers after publication

The [uncorrected trace](priority-dense-markers.md) found 54 settled
original-list mismatches. Close reconciliation changed DOM markers
without changing the retained plan. The next plan already named the
correct option, so its patch left the close-time markers in place.

## Fixture boundary

The [opt-in hook](../../../tools/cem-components/priority-dense-marker-correction.mjs)
runs synchronously after successful publication in the disposable page.
The disposable worker attaches the listbox and three option marker records
to its plan handle. The render plan and patch operations stay unchanged.
The extra data lets the hook check the actual published markers without
a worker round trip between keys.

The hook requires the latest dense capture immediately after the most
recent admitted close, matching owner revision and value, a current token
and snapshot, matching live selection and retained rows, and a publication
with no marker writes or structural changes. It checks all seven attributes
against the plan and the most recent outstanding close writes before
reversing exactly five mutations. A newer edit, unrelated mutation,
intervening patch, replacement node or earlier correction invalidates
the old evidence. No value setter, focus move or extra render is used.

The [audit](../../../tools/cem-components/priority-dense-marker-report.mjs)
replays worker patches and corrections separately. It checks the observed
inverse mutations against the recorded close and compares the resulting
DOM with the worker plan collected after the route. It distinguishes
which close wrote the stale attributes from when the correction ran.

## Recorded publications

The [controlled check](../../../tools/cem-components/priority-dense-marker-correction-check.mjs)
reconstructed the last post-key publication for each eligible baseline
trial in both browsers. Each engine corrected all 54 stale cases and left
154 aligned cases unchanged. Repeated calls made no further mutations.
The other 32 trials had no post-key publication to replay. All 31 refusal
cases per browser produced zero writes. The replay uses actual DOM nodes
and recorded publication metadata. It does not reproduce keyboard timing.

## Live keyboard results

**The original list settled with the intended markers in 240/240
trials.** Chromium 148.0.7778.96 and Firefox 150.0.2 ran the same ten
profiles as the uncorrected trace. Reused pages covered 320 and 1280
CSS px with ordinary and vetoed closes. Fresh pages covered 320 CSS px.
These are independent timing samples.

| Reopened chooser | Final dense key | Trials | Original stale at key | Original stale at settlement | Chooser stale at settlement |
| --- | --- | ---: | ---: | ---: | ---: |
| Change | Change | 60 | 5 | 0 | 0 |
| Repeat | Change | 60 | 0 | 0 | 18 |
| Change | Repeat | 60 | 4 | 0 | 0 |
| Repeat | Repeat | 60 | 0 | 0 | 0 |

The hook corrected 61 publications across 59 trials. It reversed 35
sets of writes from the first close and 26 from the second. Nine
corrections ran between the closes and 52 ran after the second close.
The audit matched all 305 correction mutations separately from the 2,338
worker marker operations. Of 466 original publications, 132 contained
no marker operations. No unrelated marker mutations were observed.

All 120 final changes published once. All 120 repeats stayed silent.
Both live values settled correctly in all trials. The 480 admitted
returns restored the expected launcher selection and all 192 vetoes
preserved the modal route. Only the chooser list scrolled on the 120
reopenings that needed it. Page and ancestor offsets held. The request
guards skipped two original and 20 chooser requests. No scalar reversal
opportunity occurred during this run. Both scalar guards stayed enabled.

### Remaining evidence

- Nine older snapshots published marker writes after the second close
  and before the dense key. Six already showed stale markers at focus.
  All nine recovered by settlement. The current-publication correction
  leaves this interval open.
- Full agreement rose from 180/240 at the first page sample to 222/240
  after the ordered drain. The remaining 18 mismatches were on the
  chooser after a chooser repeat and a dense change. The previous run
  had ten chooser mismatches. Timing varied, so these counts alone do
  not establish a change in chooser behavior.
- All ten strict runs exited 1 with 24 failed sequences each and no
  browser errors. The pre-reconciliation closed-selection failure
  remained in every trial. Initial checks recorded 29 visibility, 16
  opening selection and 16 first-key selection failures. High was
  clipped at the admitted Escape in Chromium 320 veto trial 0.
- The audit rejected 14 altered correction traces. All 5,578 retained
  files matched their hashes. Prior reports reproduced byte for byte.
  Keep all original failures, including the 54 baseline mismatches,
  separate from this fixture result.

Both request guards, both scalar checks, cancellation, list-only reveal,
native focus and selection, queued processing and event batching remain
in place. The shipped runtime, demos, tooltips and densities are unchanged.

## Reproduction

Run the controlled check with the uncorrected traces.

```bash
node tools/cem-components/priority-dense-marker-correction-check.mjs \
  dist/reports/priority-dense-markers-01/*/second-return.json
```

For the live comparison use the [keyboard commands](priority-dense-live.md#reproduction)
with a new directory, revision `ae3d5ed9`, only the `on` arm and both
`--trace-dense-markers` and `--correct-dense-markers`. Use the same
second-return report and retain each strict exit. The report separates
`original.corrections` from worker operations. The optional scalar
replay is independent of this check.

Local evidence is under `dist/reports/priority-dense-correction-01/`.

## Next step

Test a fixture-only response to a patch that was prepared before close
and published afterward, before the next dense key. Check whether the
newer close selection can stay visible without overwriting a later edit
or preventing the final publication correction. Keep chooser findings
separate. Stop before shared behavior or [scheduling changes](../../../docs/cem-paired-selection-contract.md#scheduling-constraint).
