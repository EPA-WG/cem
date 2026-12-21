# Protecting the original Priority selection before the next key

The [previous correction](priority-dense-correction.md) left nine original
lists showing an older selection at the final Home or End. In each trace,
a dense render started before the chooser changed. Its patch arrived
after the second admitted close and before the user pressed the next
dense key. The live value was current while the active descendant,
selected option and visible highlight described the earlier choice.

## Fixture boundary

The disposable page accepts `--protect-late-markers` only with original
marker correction enabled. The [hook](../../../tools/cem-components/priority-dense-marker-correction.mjs)
keeps the snapshot from the immediately preceding dense edit. Only an
admitted close arms protection. The first dense keydown expires it even
when the user repeats the selection and no change event follows.
A new capture, newer snapshot or trial reset also invalidates the old
evidence.

The first original publication after close must carry that exact token
and a successful seven-attribute patch. The hook checks the worker plan,
retained nodes, observed writes, pre-patch markers, owner revision and
live selection before restoring the five changed attributes. It leaves
the worker plan and raw patch intact. The [audit](../../../tools/cem-components/priority-dense-marker-report.mjs)
checks timing and replays the protection separately from both the patch
and any subsequent correction.

- On a change back to the older endpoint, the worker already has that
  endpoint. A current publication with zero marker operations can undo
  the five protection writes once the new edit is verified.
- On a repeat, the full current patch restores agreement with the worker.
  The fixture makes no further writes.

No extra wait, render, focus move or value assignment was added to the
live route. Both request guards, both scalar guards, chooser and original
correction, native cancellation, list-only reveal and ordinary queued
updates stayed enabled. Production runtime, demos, densities and
supplemental tooltips are unchanged.

## Recorded cases

The [controlled replay](../../../tools/cem-components/priority-dense-marker-correction-check.mjs)
used real DOM nodes and recorded metadata from the previous 240 trials.
Both engines protected all nine stale cases and left 43 aligned cases
untouched. The remaining 188 had no original publication in the interval.
Each engine then reproduced all five changes and four repeats on the
protected DOM. All 37 refusal cases per browser made zero writes,
including a veto without admission, an intervening key and a newer edit.
These checks isolate the hook from browser scheduling.

## Live keyboard results

**The original list agreed with the live selection at focus, at the
final key and at settlement in 240/240 trials.** Chromium 148.0.7778.96
and Firefox 150.0.2 ran 24 keyboard sequences per profile. Each engine
used reused pages at 320 and 1280 CSS px with ordinary and vetoed closes,
plus fresh pages at 320 CSS px.

| Reopened chooser | Final dense key | Trials | Protected late patches | Stale original at key or settlement | Stale chooser at settlement |
| --- | --- | ---: | ---: | ---: | ---: |
| Change | Change | 60 | 3 | 0 | 0 |
| Repeat | Change | 60 | 0 | 0 | 20 |
| Change | Repeat | 60 | 4 | 0 | 0 |
| Repeat | Repeat | 60 | 0 | 0 | 0 |

Seven live patches triggered protection, three in Chromium and four in
Firefox. All three subsequent changes reversed the protection on a
current publication with no marker operations. All four repeats received
a full patch. Counts are timing samples, not estimates of incidence.

The audit separated 35 protection writes and 380 correction writes from
2,212 worker marker operations across 456 original publications. Of the
76 corrections, 44 reversed first-close writes, 29 reversed second-close
writes and three reversed protections. No unrelated marker writes appeared.

All 120 final changes emitted once and all 120 repeats stayed silent.
Both live values settled correctly throughout. All 480 admitted returns
restored the expected launcher state and all 192 vetoes kept the dialog
open. Only the list scrolled on the 120 reopenings that needed movement.
The request guards skipped two original and 15 chooser requests. The
scalar guards prevented two reversals after chooser edits and one after
a dense edit.

### Remaining evidence

- Full agreement rose from 181/240 at the first page sample to 220/240
  after settlement. In all 20 remaining cases the closed chooser retained
  the entry markers. Its snapshot, live value and worker plan reflected
  the subsequent dense edit, but no chooser publication wrote markers.
  The same pattern occurred in the previous 18 chooser failures. The
  existing chooser correction requires a chooser edit.
- All ten strict profiles exited 1 with 24 failed sequences each and no
  browser errors. Every trial retained the closed-selection failure
  before reconciliation. Initial checks also recorded 25 visibility,
  17 opening selection and 17 first-key selection failures. Counts overlap.
- The audit rejected 18 altered traces or configurations. Earlier reports
  reproduced byte for byte and all 5,643 retained files matched their
  hashes. Keep earlier raw failures, including the nine original-list
  mismatches and prior clipping evidence, separate from these results.

## Reproduction

Run the controlled replay against the preceding unprotected profiles.

```bash
node tools/cem-components/priority-dense-marker-correction-check.mjs \
  --protect-late-markers dist/reports/priority-dense-correction-01/*/second-return.json
```

For the live run, use the [keyboard commands](priority-dense-live.md#reproduction)
with a new directory, revision `8ad04acf` and only the `on` arm. Add
`--trace-dense-markers --correct-dense-markers --protect-late-markers`.
Retain each strict exit and run the second-return report. The report
separates `original.protections` from `original.corrections.fromProtection`.
The optional scalar replay is independent.

Local evidence is under `dist/reports/priority-late-patch-01/`.

## Next step

Test a fixture-only chooser correction after a silent chooser repeat and
a subsequent dense change. Require a current dense capture and a matching
chooser publication with no marker operations before reversing the
outstanding entry writes. Keep the existing chooser-edit path separate.
Stop before shared behavior or [scheduling changes](../../../docs/cem-paired-selection-contract.md#scheduling-constraint).
