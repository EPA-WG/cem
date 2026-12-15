# PS-01 paired Priority timing

**Blocked at the task boundary.** On the [Priority pilot](priority-chooser-pilot.md),
a trusted action can reach the page before the first available queued
selection update. Waiting for that update can leave the background exposed.
The [proposed contract](../../../docs/cem-paired-selection-contract.md)
requires both timely delivery and correct selection. Stop before PS-02.
No binding, runtime behavior, component, demo, token or density changed.

## Evidence

The [probe](../../../tools/cem-components/priority-task.mjs) used the
committed select page at `11656ee6`, Light, super-compact page density
and the existing normal-density chooser. Chromium 148.0.7778.96 and Firefox
150.0.2 ran at 320 and 1280 CSS pixels with mouse, emulated touch and
keyboard. The results describe these runs. Browser scheduling and concurrent
load affect timing.

| Mode | Pace | Complete sequences passing | Opening frames current | Stale | No pre-edit frame |
| --- | --- | ---: | ---: | ---: | ---: |
| Control | Rapid | 0/212 | 0 | 211 | 1 |
| Control | Synchronized | 0/212 | 0 | 212 | 0 |
| Candidate | Rapid | 114/212 | 167 | 0 | 45 |
| Candidate | Synchronized | 207/212 | 212 | 0 | 0 |

The control failed entry agreement in all 424 sequences. For the rapid
candidate, 37 callbacks followed input and eight had no open first session
to sample. Excluding them from frame observations does not exclude any
sequence from the result. All 848 sequences retained their option nodes and
had no runtime diagnostics. Each of the 24 timing profiles exited nonzero
after recording a complete report with at least one failing sequence.

The control used ordinary bindings with trace hooks and a timing marker.
The isolated candidate read the same captured scalar revision. It took the
first of the already queued list render's preparation and a zero-delay task
posted before the owner's render. It used the silent setter with its extra
render suppressed, updated both retained sets of option markers and active
descendants, then let ordinary rendering continue. Dialog preparation also
waited for any outstanding pair task. No projection ran in the bubbling
listener. The experiment uses private hooks and known retained nodes.
It does not implement discovery, lifecycle validation or rejection of stale
ordinary renders.

Each pointer profile covered six ordered first changes and all three next
choices. Each keyboard profile covered eight Home/End combinations. Both
also repeated Low → High → Low with the first ordinary owner, dialog or
chooser render held separately for 100 ms inside its settlement promise.
The delay is fault injection. The candidate's minimal operation was allowed
to run at task entry. Each sequence closed with Done or Escape, edited the
original again, then checked settled state and reopening.

Rapid runs used calibrated coordinates or direct key presses without waits,
retries or screenshots between actions. Synchronized runs let the chain
settle before the second edit and again before close. Launch and initial
focus navigation remained immediate. Disagreement on entry, a missed route,
unexpected event counts, a stale return, or disagreement on reopening each
fails the sequence. Results overlap. Resetting a divergent starting state
between independent cases never replaces the preceding result.

## Where the sequence breaks

- In the first 320px Chromium mouse candidate run, the owner captured Normal
  at 7.7 ms. Child preparation ended at 14.2 ms. The intended Low press hit
  the original host at 18.8 ms while the page was still interactive. The
  later High edit also reached the original. The task ran at 69.2–70.2 ms
  and native opening started at 78.4 ms. No artificial delay was active.
- In another Chromium run, immediate Shift+Tab after Enter moved focus back
  to the original before the modal appeared. Home reached Done despite a
  wait before Home. All five synchronized candidate failures followed this
  ordering in Chromium with Home or End. A separate candidate run that waited
  for native visibility before Shift+Tab passed all 44 keyboard sequences
  across the two widths and browsers. It leaves the immediate failures open.
- In the third 320px Chromium touch candidate run, both lists showed Low
  after the reverse edit. At settlement the chooser's live value was Low
  while its selected row was High. The owner revision remained 11 through
  reopening. A successful early update alone cannot protect against later
  divergence.

### Rapid candidate results

| Browser | Input | Passed | Chooser press or edit key arrived before task and modal |
| --- | --- | ---: | ---: |
| Chromium | Mouse | 0/42 | 40 |
| Chromium | Emulated touch | 30/42 | 0 |
| Chromium | Keyboard | 13/22 | 3 |
| Firefox | Mouse | 29/42 | 0 |
| Firefox | Emulated touch | 23/42 | 0 |
| Firefox | Keyboard | 19/22 | 0 |

Of the 43 early actions, 37 occurred without injected delay and two each
with owner, dialog or peer work delayed. For the 40 early mouse presses,
the median interval from capture to task start was 35.25 ms. The median
measured update took 0.4 ms including instrumentation. The source render
task won the race against the fallback timer in every initial edit.

In 30 rapid candidate sequences the owner had the requested second choice
at the close request, but the original's live or rendered selection
disagreed. In 18 sequences the chooser agreed at the last task and diverged
by settlement at the same revision. All 18 remained divergent on reopening.
The probe establishes the ordering. It does not identify which later
publication rewrote each selection.

## Separate presentation evidence

A separate 320px run held the owner update after choosing High so the
initial state survived inspection. In Light and emulated forced colors,
the four control screenshots showed Normal selected and the four candidate
screenshots showed High selected. Playwright ARIA snapshots agreed in all
eight cases. Chromium's accessibility tree also confirmed all four Chromium
samples. The Firefox snapshots are DOM-derived. These stationary captures
cannot establish first rapid-frame paint or spoken screen reader output.
The timing runs sampled DOM state with an animation-frame callback. A frame
after the next edit or after closure gives no opening sample.

## Decision needed

I recommend a separate feasibility test of a narrow exception for
selection state at native entry and return. Reconcile only prevalidated
retained selections and their markers immediately before exposure, and
guard against later stale renders. Keep all other rendering task-batched.
This would permit observable selection writes outside the queued render,
so it needs explicit approval. No change to native modality, replay of
missed input or relaxation of the agreement requirement is proposed.

Keep the original 24 stale openings, [40 lost edits](priority-second-edits.md),
[isolated sequencing failures](priority-sequencing.md), 192 original spacing
candidates and [56 multiple-selection losses](selection-chooser-paired-verification.md)
open. Native text selection, tooltips, dense controls and prior evidence
remain untouched. No target-size exception or wider rollout is authorized.

## Reproduction

With built dependencies, run from the repository root. Each invocation
requires a fresh output directory. A failed sequence exits nonzero after
saving the report. Collect every profile independently.

```sh
probe=tools/cem-components/priority-chooser-probe.mjs
out=$(mktemp -d)
for browser in chromium firefox
do
  for width in 320 1280
  do
    for input in fine coarse keyboard
    do
      for mode in control task
      do
        node "$probe" "$out/$browser-$width-$input-$mode" "$browser" "$width" "$input" 11656ee6 --ps01="$mode"
      done
    done
    node "$probe" "$out/$browser-$width-focus" "$browser" "$width" keyboard 11656ee6 --ps01=keyboard-open
  done
  node "$probe" "$out/$browser-views" "$browser" 320 fine 11656ee6 --ps01=views
done
```

Local reports in `dist/reports/priority-ps01-01/` separate `matrix-*`
timings, `focus-*` keyboard comparisons and `paint-*` presentation checks.
Earlier `smoke`, `trial-*` and `check-*` attempts retain calibration errors,
the incomplete close observer and a divergent setup interruption. Their
rows are excluded from the matrix.
