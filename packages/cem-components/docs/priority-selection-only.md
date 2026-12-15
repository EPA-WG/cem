# Priority selection-only render experiment

**Avoiding the chooser's extra render improved immediate reopening from
63/212 to 195/212 strict passes.** All 148 sequences that changed the first
modal choice delivered the fourth action inside the reopened modal. Five
interaction failures and 12 unreached delay conditions keep PS-01 open.
There is no production change or approval to advance to PS-02.

## Scope

The [probe](../../../tools/cem-components/priority-selection-only.mjs)
runs on a disposable copy of the Priority demo. Both arms use the earlier
[guarded modal boundaries](priority-modal-boundaries.md) and
[child-work tracer](priority-child-work.md). The control retains the
chooser's full selection render. The candidate passes `render: false`
to the real slice setter only for a changed selection during a trusted
modal option click or Home/End on the retained three-choice list.

The probe reconstructs the expected selection, active option and label
from the prior slices. It checks the owner, live value, option identity,
order and labels. Other updates take the existing path. This test depends
on known static rows, the guarded fixture's stale-attribute interception
and a paired owner with an actual published value. It establishes no
general rule for form controls, rich or dynamic options, scrolling or
other keys.

Both arms retain ordinary batching, the queued pair update, native
preparation and focus restoration. No extra wait, screenshot or retry
separates rapid actions. No changes were made to dense originals,
supplemental tooltips, native selection or theme sizing.

## Matched runs

Chromium 148.0.7778.96 and Firefox 150.0.2 ran at 320 and 1280 CSS pixels
with mouse, emulated touch and keyboard. Each set of 212 includes 176
ordinary sequences and 12 each with a requested 100 ms hold on owner,
dialog or chooser work. The first modal choice is compared with the
preceding dense edit. Immediate reopening attempts a fourth edit without
waiting for the previous three to settle.

| Immediate reopen | Changed choice | Same choice | Total | Fourth action outside modal |
| --- | ---: | ---: | ---: | ---: |
| Traced control | 5/148 | 58/64 | 63/212 | 148 |
| Selection-only candidate | 135/148 | 60/64 | 195/212 | 4 |

In the control, 141 outside actions arrived while waiting for a render
requested by a chooser edit and seven while waiting for metadata work.
One more keyboard action reached Done inside the modal. There were 22
rejected processing submissions in control traces. All observed child
waits resolved and there were no participant diagnostics. Preserve the
[earlier run](priority-child-work.md) separately. Scheduling affects counts.

In the candidate, 356 changed modal edits skipped a render and 64
unchanged choices took the ordinary path. No selection update requested
a chooser render. All 132 chooser requests from host mutations remained
eligible. All 693 queued pair completions agreed on live value, index,
selected values, selected row, active row and active descendant.
The 424 child waits completed. A fourth action inside the modal alone
does not establish that the whole sequence passed.

The separate candidate runs that settle before reopening passed **212/212
rapid and 212/212 synchronized**. All 72 requested delays ran there.
These runs recorded 296 skipped renders, 1,090 paired task completions
and 848 child waits. All 652 skipped calls across the two candidate
matrices left the pending chooser request and render token unchanged.

## Remaining failures

- **Dense live value changed back.** Chromium at 320px with touch started
  High, chose Normal in the original and Low in the chooser. At return
  focus and at the end of the queued task (163.6 ms), the original was
  Low in both live and selected state. At the next pointerdown (172.9 ms)
  and click, its live value was Normal while Low remained selected.
  The High edit still succeeded. A [follow-up trace](priority-dense-rollback.md)
  reproduced the rollback inside scalar model synchronization.
- **Three pending child waits.** Chromium 1280px touch, Firefox 320px
  mouse and Firefox 320px keyboard missed the fourth action after an
  unchanged modal choice. Each pending request came from
  `data-cem-template-artifact-id` and `data-cem-data-revision` together.
  Attribute names alone cannot establish whether the work is redundant.
- **Firefox focus.** At 320px, Escape returned focus to the launcher.
  Focus then moved to the dense Priority list before Shift+Tab. Home
  reached Reviewer and a second preparation never started. Retain this
  separately from the pending waits.
- **Twelve missing chooser delays.** Every immediate candidate profile
  completed the requested edits in the chooser-delay row without starting
  the targeted render in time for the hold. Each retains its original
  `missing delay` failure. No substitute delay was added.

A separate limitation applies even where the route passed. At the start
of closing, the chooser's selected marker still lagged its live value
in 57 immediate and 47 rapid settled-reopen sequences. The return hook
reconciles the original. These samples do not prove same-list rapid
repetition or first-frame paint.

## Independent readiness check

In Light and emulated forced colors at 320px in each engine, the test
first publishes Low through Home on the dense list. End selects High in
the modal. All four settled screenshots and Playwright ARIA snapshots
showed High selected with the list focused. These are stationary checks,
with no claim about spoken output or the first rapid frame.

After Escape, the probe holds a real label update on the closed chooser
and opens again. In all four samples, the launcher remained focused and
busy, the dialog stayed hidden and the child wait tracked that request.
Release preceded successful settlement and native entry. The list then
had the new name “Priority level” and High selected. Escape restored
launcher focus. This exercises genuine pending work separately from the
12 unreached timing conditions.

## Reproduction

Use built dependencies and a fresh output directory. Continue through
nonzero exits to retain both immediate matrices.

```sh
probe=tools/cem-components/priority-chooser-probe.mjs
out=$(mktemp -d)
for browser in chromium firefox
do
  for width in 320 1280
  do
    for input in fine coarse keyboard
    do
      for mode in trace-reopen selection-reopen selection-only
      do
        node "$probe" "$out/$browser-$width-$input-$mode" "$browser" "$width" "$input" 37faeb10 --ps01="$mode"
      done
    done
  done
  node "$probe" "$out/$browser-views" "$browser" 320 fine 37faeb10 --ps01=selection-views
done
```

Local evidence is in `dist/reports/priority-selection-only-01/` under
`matrix-*`, `routes-*` and `readiness-*`. The pilot, initial view failures,
entry diagnostic and seeded calibration remain separate. Initial views
attempted entry before any owner capture. The fixture could read the
template default on both lists but had no published owner value to
reconcile. The readiness check now uses an actual first edit like the
timing runs. Cold opening remains outside this experiment.

Replay reproduced all 848 current and 2,164 earlier verdicts. The 73
focused regression tests passed across batching, native selection, native
surfaces, select, dialog and tooltip. Nx flagged the cached
`@epa-wg/cem-ml:build` and `cem_ql:build:wasm` prerequisites as flaky.
