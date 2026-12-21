# Replaying Priority chooser edits on the dense original

**Both lists agreed after settlement in all 528 main trials.** A new
request on the original repaired eight cases where the live value needed
to change but the authored value stayed the same. An older request could
also reverse a newer edit. The fixture guard prevented both such conflicts
it encountered. The rapid guarded run alone never reached that race.

This experiment leaves the runtime, shipped demo, native focus and selection,
supplemental tooltips, densities, queued rendering and
[scheduling decision](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
unchanged. Every strict route still failed at an earlier sample.

## What changed in the fixture

Both arms add a `value-request` to the original four-row list only for
Priority events captured through `cem-dialog`. The existing three-row
chooser still receives revisions from `cem-select`. The
[fixture hook](../../../tools/cem-components/priority-original-replay.mjs)
matches a chooser capture to the owner's snapshot, render token and actual
request write on the original. Observe records the normal model assignment.

Guard skips that assignment only when a newer dense capture, owner revision,
owner value and live original agree and conflict with the proven request.
The same owner, dialog, chooser and original must remain connected and
bound. The original must be an initialized scalar control with unchanged
payload and mode, outside a form and without pending or typed selection.
The model still consumes the request revision. It leaves the prior authored
value intact and checks again if the stale scalar is read a second time.
No setter, synthetic event, queue flush or focus transfer implements the guard.

The [audit](../../../tools/cem-components/priority-original-replay-report.mjs)
checks both request provenance and the following model assignment or silent
slice update. It also counts subsequent original reversals independently.
The chooser and marker audits follow only chooser requests.

## Immediate reopening

Chromium 148.0.7778.96 and Firefox 150.0.2 ran in Light with reduced
motion at 900 CSS pixels high. Reused pages cover 320 and 1280 CSS pixels
wide. Fresh pages reload for each 320px trial. The dense original stays
super-compact and the chooser stays normal density.

The first chooser edit gets the existing page wait. Escape, Shift+Tab,
the dense edit, Tab and Enter then run without a settlement wait. The
probe retains entry reconciliation, native dialog readiness, listbox focus
and [marker correction](priority-marker-correction.md). Home or End changes
the endpoint or deliberately repeats it, followed immediately by Escape.

| Route | Trials | Original requests consumed | Repairs without a value write | Late chooser reversals | Clipped at edit |
| --- | ---: | ---: | ---: | ---: | ---: |
| Reused, observe | 96 | 144 | 2 | 7 | 47 |
| Reused, guard | 96 | 144 | 4 | 4 | 47 |
| Fresh, guard | 48 | 72 | 2 | 3 | 22 |

All 120 changes published once and 120 repeats stayed silent. All 240
closed samples were stale before reconciliation. Both lists agreed at
settlement, including live values, selected indices and values, active and
selected rows and active descendants. The previous marker-only comparison
left four originals stale in 144 trials. Timing varies between runs.

The 14 late reversals were in the **opposite direction**. An earlier dense
request reached the chooser after its next edit. All recovered. The original
guard did not intervene in any reopening trial. Keep the 116 clipped
selections and seven page-wait mismatches open separately.

## Newer dense edit

From Low or High, one arrow chooses Normal. Escape and Shift+Tab return
to the original, where End or Home chooses the opposite endpoint. This
forces a real dense edit whether the original still shows its starting value
or has already consumed Normal. The separate 320px control waits one
animation frame after the arrow and before Escape. Neither route waits
between Escape, Shift+Tab and the dense key.

| Route | Trials | Requests consumed | No request write | Stale reads | Reversals | Skips |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Rapid, observe | 96 | 13 | 83 | 5 | 5 | 0 |
| Rapid, guard | 96 | 7 | 89 | 0 | 0 | 0 |
| One frame, observe | 48 | 29 | 19 | 5 | 5 | 0 |
| One frame, guard | 48 | 26 | 22 | 2 | 0 | 2 |

All twelve stale reads occurred in Chromium. The owner had written the
request before the dense edit, but the model read it afterward. Both guarded
reads preserved the newer endpoint, once each for Low and High. The ten
unguarded reversals recovered by ordered settlement. All 288 routes still
had selection mismatches at the launcher and dense key. No live Firefox
trial exercised a conflicting read.

[Controlled checks](../../../tools/cem-components/priority-original-replay-check.mjs)
use the disposable model with simulated publication metadata. Eleven cases
per browser cover writes on either side of the newer capture, a second
read, ordinary and equal-value requests, wrong source or token, a different
live value, pending and typed values, detachment and reset of trace history.
These controls establish guard behavior independently of race frequency.

## Reproduction and retained evidence

Use the existing browser builds and a new output directory. Expected strict
failures return 1. Check each failure file and retain incomplete runs separately.

```sh
out=$(mktemp -d)
node tools/cem-components/priority-original-replay-check.mjs
for engine in chromium firefox; do
  for profile in reuse-320 reuse-1280 fresh-320 newer-320 newer-1280 frame-320; do
    for mode in observe guard; do
      if [ "$profile-$mode" = fresh-320-observe ]; then continue; fi
      case "$profile" in
        newer-*|frame-*) set -- --ps01=open-chooser --dense-return=newer ;;
        *) set -- --ps01=open-chooser-page --dense-return=single --correct-markers \
             --trace-markers --immediate-reopen --reconcile-entry ;;
      esac
      case "$profile" in
        fresh-*) set -- "$@" --fresh-reopen ;;
        frame-*) set -- "$@" --newer-frame ;;
      esac
      path="$out/$profile-$mode-$engine"
      status=0
      node tools/cem-components/priority-chooser-probe.mjs "$path" "$engine" \
        "${profile#*-}" keyboard 124af75a --trace-writes --candidate=dense-replay \
        --original-replay="$mode" "$@" > "$path.log" 2>&1 || status=$?
      echo "$status" > "$path.status"
    done
  done
done
node tools/cem-components/priority-original-replay-report.mjs \
  "$out"/*/dense-return.json "$out"/*/immediate-reopen.json
node tools/cem-components/priority-immediate-reopen-report.mjs \
  --entry-audit "$out"/*/immediate-reopen.json
node tools/cem-components/priority-native-reopen-report.mjs "$out"/*/immediate-reopen.json
```

Local evidence in `dist/reports/priority-original-replay-01/` includes
22 main profiles and four separate 320px observation pilots before the
second-read check. The pilots recorded 48 rapid returns with two original
reversals and 48 reopenings with two unchanged-value repairs and one late
chooser reversal. All 26 profiles saved 24 complete trials and exited 1
on strict assertions. All retained their nodes without runtime diagnostics
or page errors. Earlier raw failures remain open.

## Next step

Test a fixture-only guard for the 14 late chooser reversals. Trace the
dense revision through the dialog and verify it at chooser consumption
against the newer chooser edit. Keep the original guard, marker checks,
same-choice controls, native readiness and queued updates. Stop before any
shared change or decision on request precedence.
