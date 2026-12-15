# Why the dense Priority list reverted after the queued update

**The original list consumed an older scalar `value` during its own
`beforeRender`.** The owner had written Normal while Normal was current.
Before the dense list processed that attribute, the chooser published Low
and the queued pair update finished with both lists on Low. The original
then treated Normal as a new authored value. Its live selection reverted
while the retained row, active descendant and owner still indicated Low.

This explains how the [previous Chromium failure](priority-selection-only.md#remaining-failures)
can occur. That recording had no internal read trace. The new experiment
captured the writer independently and reproduced the failure with controlled
ordering. PS-01 and the [paired selection proposal](../../../docs/cem-paired-selection-contract.md)
remain open. There is no production change.

## The write

The [dense tracer](../../../tools/cem-components/priority-dense-rollback.mjs)
records the host property setter, attribute writes and reads, mutation
requests, queue joins, local input epoch, owner revision, slice updates
and both list snapshots. It observes the loaded
[choice-select capability](../../cem-elements/src/lib/choice-select-capability.ts)
on the disposable page. The prior scalar read is tracked separately from
the current attribute and checked against the capability's authored value
when a checkpoint is available.

1. A parent update writes `value="normal"` and queues the original list.
   The [existing fixture guard](../../../tools/cem-components/priority-task.mjs)
   allows the write because the owner still says Normal.
2. The chooser changes to Low. The silent property setter updates live
   selection and advances the dense input epoch. The pair task agrees on
   Low. The previously queued attribute is still Normal.
3. The read stack leads from `performRender` through `beforeRender` to
   `synchronizeModel`. The scalar branch compares Normal to the previously
   consumed High. It takes the changed authored value and assigns the
   normalized set to `state.selection`. By entry to `setInstanceSlices`,
   the live value is already Normal. The local input epoch and owner
   revision did not change during that hook.
4. The owner and DOM markers still say Low. No new attribute write occurred
   between queuing and rollback. A guard that checks only the moment of
   writing the attribute cannot catch this order.

## Reproducing the original symptom

The controlled run alternates 12 early and 12 late releases of the real
dense Normal request. Both schedules keep the request pending in ordinary
preparation. Early releases finish before choosing Low. Late releases wait
for the native close event and the queued pair task. The owner, dialog and
chooser remain free to render. A fresh Low publication can therefore repair
the live state before the next touch.

| Dense Normal request | Low reverted to Normal after the pair task | Still wrong at next pointerdown and click |
| --- | ---: | ---: |
| Early | 0/12 | 0/12 |
| Late | 12/12 | 4/12 |

These columns isolate the first Low edit. Each schedule also had one
Low-to-High rollback after the fourth edit. Strict whole-sequence passes
were 11/12 early and 0/12 late. The separately retained pilot had 12/12
late rollbacks with five still present at pointerdown. Timing varies.

In row 4 of `ordered/ps01.json`, request 26 shows the full sequence.

| Elapsed | Observation |
| ---: | --- |
| 60.2–61.4 ms | Owner revision 17 wrote Normal. The dense request entered the hold. |
| 85.4 ms | The owner captured Low at revision 18. |
| 103.3–111.1 ms | The dense setter applied Low. Focus returned to the launcher and the dialog closed. |
| 115.4 ms | The queued task ended with both controls on Low. The request was released. |
| 116.1–116.3 ms | The capability read Normal and replaced Low at the same input epoch, 18. |
| 118.6 ms | The High press found live Normal at index 1, with Low still selected and active in the DOM. |

## Rapid runs without holds

Seven batches repeated High → Normal → open → Low → Done → High →
reopen → Low. These used trusted Chromium touch emulation at 320 CSS
pixels, with no additional wait between actions. Keep this evidence
separate from the controlled reproduction.

- **143/168 passed** with the added rollback check. There were 26 rollbacks
  in 24 sequences. An additional sequence missed the fourth action during
  a chooser wait triggered by template and revision metadata alone.
- In 17 cases Low reverted to Normal while the first modal was still open.
  Closing reconciled the original before the next press. Four High-to-Low
  cases occurred after the reverse edit joined the pending request and
  advanced its render token. Five Low-to-High cases followed the fourth
  edit. No unheld run in this set repeated the original next-press failure.
- All 26 changes followed a value mutation queued at an older owner
  revision and input epoch. The selection markers stayed on the newer
  choice. Replacing a render token alone does not establish which owner
  revision supplied the attribute.

Across the 168 rapid and 24 controlled sequences, all 767 pair tasks ended
in agreement and all 384 native child waits completed. Participant identity
was retained with no diagnostics. The ordinary batching policy, original
density, native selection and supplemental tooltips were unchanged.

## Recommended next experiment

Test a **paired scalar revision check at consumption** in isolation.
Associate the authored scalar with its owner revision when published.
Check whether it has been superseded when the retained list synchronizes
its model, including when another edit joined the same queued request.
Keep legitimate later owner changes, including a return to an earlier
value, observable. Preserve unpaired controls and explicit requests.
Do not discard an entire render, bypass child waits or change batching.
Stop before production adoption. Keep metadata waits and Firefox focus
separate.

## Reproduction and evidence

With built dependencies, use a fresh output directory. Failures intentionally
produce a nonzero exit after the report is saved.

```sh
probe=tools/cem-components/priority-chooser-probe.mjs
out=$(mktemp -d)
node "$probe" "$out/rapid" chromium 320 coarse 18c34f63 --ps01=dense-reopen
node "$probe" "$out/ordered" chromium 320 coarse 18c34f63 --ps01=dense-order
```

Local evidence is under `dist/reports/priority-dense-rollback-01/`.
The six concurrent `trace-*` batches and `rapid-final` supply the rapid
counts. The `ordered` batch supplies the controlled comparison. Keep
`pilot`, `rapid-1` through `rapid-4` and `order-pilot` separate. The first
five predate the added rollback verdict. `denseTransitions` indexes the
ordered trace in each row. Tracing and concurrent browser load affect
timing. These samples do not estimate device failure rates.

Replay matched 336 current and 3,012 earlier verdicts. All 73 focused tests
passed across event batching, native selection, native surfaces, select,
dialog and tooltip. Nx flagged the cached `@epa-wg/cem-ml:build` and
`cem_ql:build:wasm` prerequisites as flaky.
