# Firefox Priority selection during setup

**PS-01 remains open.** The [retained 320px failure](priority-chooser-reveal.md#retained-selection-evidence)
showed High live with Low marked at Home. Its write history starts at
ready. It records chooser token 64 on the Home setter, then a Low
snapshot and publication at token 66. No earlier High publication can
be reconstructed from that history.

The [setup observer](../../../tools/cem-components/priority-setup-trace.mjs)
starts separately on the dense Home or End key. It records both existing
page waits, launcher activation, dialog focus and the first chooser key.
The regular edit observer still starts at ready. Setup never activates
the local marker path. The probe reads worker plans after the keyboard
route and leaves native focus, list-only reveal, active markers, both
request guards, both scalar checks, late patch protection and ordinary
batching intact.

## What reached the chooser

In reused Firefox run 8, zero-based trial 7 reproduced High live with
Low marked **at Shift+Tab**. The sequence was as follows.

1. End changed the original to High at owner revision 26. Owner token 56
   published dialog data revision 27. The first page wait ended with
   Low still on the chooser.
2. Dialog snapshot 129 did not publish during setup. After Enter,
   dialog token 132 delivered High and value request 26. At initial
   dialog focus the chooser still held Low.
3. The chooser consumed request 26 and changed its live value to High.
   Its retained plan still selected Low at Shift+Tab and at the start
   of the second wait.
4. Chooser token 54 published seven attribute operations during that
   wait. The active descendant, active flags and selected flags agreed
   with High before Home.

The [runtime wait](../../cem-elements/src/lib/cem-elements.ts) follows
work on each instance. The page waits concurrently, then takes two
animation frames. A parent can queue new child work after the child's
own wait finishes. The first wait demonstrably missed later work. The
trace does not prove that the second wait missed the same work in the
historical trial.

## Results

Firefox 150.0.2 at 320px completed 192 reused and 24 fresh trials.
The first wait followed the dense setup key. The second followed
Shift+Tab back to the chooser. Each row counts disagreements with
the intended selection at that boundary. Counts overlap.

| Boundary | Reused changes (96) | Fresh changes (24) | Reused repeats (96) |
| --- | ---: | ---: | ---: |
| First wait including frames | 96 | 24 | 0 |
| First dialog focus | 4 | 1 | 0 |
| Shift+Tab | 4 | 1 | 0 |
| Second wait starts | 4 | 1 | 0 |
| Second wait promises resolve | 0 | 0 | 0 |
| Ready and first Home or End | 0 | 0 | 0 |

After the first wait, 89 changes still awaited the new scalar, ten
had the scalar but an older live value and 21 had the new live value
with older markers. At Shift+Tab three still lacked the scalar and
two had stale markers. All 120 changes published the corresponding
seven marker operations before the first endpoint key. The original
Home failure did not recur.

All nine runners retained exit 1. The closed chooser lagged at dense
keyup in all 216 sequences and at page return in 108. All 432
launcher returns aligned, both lists settled in all 216 sequences
and no exposure sample showed clipping.

## Reproduction

Use the [reveal profiles](priority-chooser-reveal.md#reproduction) at
revision `d66a9577` with `--trace-setup` added. Run Firefox 320px with
ordinary close, no consecutive keys, eight independent reused-page runs
and one fresh-document run. Keep each 24-sequence file separate for the
geometry, second-return and exposure reports. Include `--keyup` for
exposure. Run the combined audit with

```bash
node tools/cem-components/priority-setup-report.mjs dist/reports/priority-setup-01/*/second-return.json
```

The audit checks the published tokens against snapshots, request
revision, model assignment, worker operations, retained markers and the
existing first-key record. Ten altered publication samples were
rejected. Earlier comparisons reproduced and 6,093 retained files
matched their hashes. The added reads can affect timing.

## Decision

Test a controlled delay of the chooser worker response after the live
High assignment through the first Home key in the disposable fixture.
Compare with an unheld control and check whether the older response
can overwrite the newer Low selection. Keep this experiment separate
from natural timing. Approval is pending because it deliberately
changes response timing. No shared behavior change is proposed.
