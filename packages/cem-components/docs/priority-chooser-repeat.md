# Priority chooser markers after a silent repeat and dense edit

The [late patch fixture](priority-late-patch.md) left 20 closed choosers
showing the entry selection after settlement. The user repeated the
selected endpoint in the chooser, closed it and chose the opposite
endpoint on the original. The worker already held the final selection,
so its current patch contained no marker operations. The DOM still had
the five writes made at entry. The existing chooser correction required
a change originating in the dialog, which a silent repeat never emits.

## Fixture boundary

The [disposable page hook](../../../tools/cem-components/priority-marker-correction.mjs)
uses the existing event samples. The new `--correct-repeat-markers` flag
requires late patch protection and its guard dependencies.

1. Record the admitted value and revision. Require a trusted Home or End
   on that same chooser option with no chooser input or change. A veto
   requires another silent key before the admitted native close.
2. Require an opposite endpoint key on the original after close, then
   one dense capture at the next revision. An intervening capture
   invalidates the evidence. The chooser may still lag at capture.
3. Wait for the normal publication callback. Verify the latest chooser
   snapshot, render token, applied plan, owner, both live selections and
   closed dialog. Require retained rows and no intervening marker writes,
   structural operations or prior correction.
4. Check all seven attributes against the plan and entry evidence. Undo
   only the five outstanding entry changes. Record the separate writes
   as `afterRepeat` and keep the original worker patch intact.

The [audit](../../../tools/cem-components/priority-marker-report.mjs)
reconstructs the keyboard route and checks the inverse writes independently.
The existing chooser-edit correction still requires the dialog capture.
Both request guards, both scalar guards, original correction and late
patch protection stayed enabled. Native focus, selection, dismissal,
list-only scrolling and queued rendering were unchanged. The fixture
adds no waits between keys. No shipped code, density or tooltip changed.

## Controlled replay

The [replay](../../../tools/cem-components/priority-chooser-repeat-check.mjs)
reconstructed the last chooser publication for all 60 repeat/change
trials from the previous run using recorded metadata and real DOM nodes.
Chromium and Firefox each corrected all 20 stale cases, left the other
40 unchanged and made no writes on a second call. Each engine rejected
30 cases without mutation, including a missing repeat, a veto without
another key, a newer edit, replacement rows and a mismatched worker plan.
This check isolates the correction from keyboard timing.

## Live keyboard results

**Both lists agreed with the owner in 240/240 trials after settlement.**
The original agreed at native focus and at the final key in all 240.
Chromium 148.0.7778.96 and Firefox 150.0.2 each ran 24 sequences per
profile. Reused pages covered 320 and 1280 CSS px with ordinary and
vetoed closes. Fresh pages covered 320 CSS px.

| Chooser key | Final dense key | Both aligned at first page sample | Both aligned after settlement |
| --- | --- | ---: | ---: |
| Change | Change | 60/60 | 60/60 |
| Repeat | Change | 7/60 | 60/60 |
| Change | Repeat | 60/60 | 60/60 |
| Repeat | Repeat | 60/60 | 60/60 |

The new hook corrected 16 publications, 11 in Chromium and five in
Firefox. Four followed a veto. The audit distinguished their 80 writes
from the 300 writes made by the existing chooser-edit correction and
the 1,456 worker marker operations. Live runs are independent timing
samples. The controlled replay above compares the same recorded cases.

The original list received 68 corrections and six late patch protections.
Two subsequent changes reversed those protections on a current publication
with no marker operations. Both request guards remained enabled. The
chooser guard skipped 12 requests. The scalar guards skipped one stale
write after a chooser edit and two after dense edits.

All 120 final changes emitted once and all 120 repeats stayed silent.
The 480 admitted returns and 192 vetoes preserved the expected native
focus route. Only the list scrolled on the 120 reopenings needing movement.

### Failures retained

- All ten strict profiles exited 1 with 24 failed sequences each and no
  browser errors. All 240 retained the closed-selection failure before
  entry reconciliation. Initial chooser visibility failed 26 times.
- At the first page sample, all 53 disagreements concerned the closed
  chooser. Its markers were stale in all 53 and its live selection also
  lagged in 23. The focused original was current. Later agreement does
  not establish readiness for another immediate activation.
- The audit rejected 19 altered traces or configurations. Earlier reports
  reproduced byte for byte and all 5,708 retained files matched their
  hashes. The earlier 20 settled mismatches remain in the original evidence.
  The result covers this keyboard fixture only. PS-02 remains blocked.

## Reproduction

Run the controlled replay against the previous protected profiles.

```bash
node tools/cem-components/priority-chooser-repeat-check.mjs \
  dist/reports/priority-late-patch-01/*/second-return.json
```

For live keyboard input use the [second-return commands](priority-dense-live.md#reproduction)
with a new directory, revision `37075970` and only the `on` arm. Add
`--trace-dense-markers --correct-dense-markers --protect-late-markers --correct-repeat-markers`.
Keep each strict exit and run the second-return report.
`markers.repeat.afterRepeat` counts the new corrections separately from
chooser edits. The optional scalar replay is independent.

Local evidence is under `dist/reports/priority-chooser-repeat-01/`.

## Next step

Reconcile the [PS-01 checks](../../../docs/cem-paired-selection-contract.md#verification-and-adoption)
against the accumulated evidence before extending the fixture. Separate
initial activation, immediate reopening, native return and settlement.
Identify which failures affect an exposed control and which concern a
hidden peer. Keep keyboard, pointer, delayed work and visual evidence
distinct. Stop before shared implementation or scheduling changes.
