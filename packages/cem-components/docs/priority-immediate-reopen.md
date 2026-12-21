# Immediate Priority reopening after a published dense edit

**The chooser opened with the old value in all 576 sequences.** Every
dense edit published successfully. All subsequent selection keys reached
the focused chooser. With [dense-only replay](priority-value-request.md),
120 of 144 real changes went unpublished and 125 of 144 intentional repeats
published again. The same replay fixture aligned at admission in all 288
earlier runs with a settlement wait.

## Keyboard route

The [probe](../../../tools/cem-components/priority-open-chooser.mjs) records
one continuous trace. After the first chooser edit or burst it sends Escape,
Shift+Tab, Home or End on the original, Tab and Enter. There is no page
evaluation, settlement wait, delay or retry between those presses. The
dense keyup is the shared boundary when splitting the trace afterward.
The dense control had the requested live value and the owner had captured
one input/change pair and advanced one revision by that keyup.

The [reopening check](../../../tools/cem-components/priority-native-reopen.mjs)
samples admission just before native `showModal()`, opening, first focus
and return from the native call. First focus always reached the listbox.
After Enter the probe still checks modal visibility, observes Done focus,
sends Shift+Tab and verifies listbox focus before Home or End. This tests
immediate launch. It leaves keystrokes during dialog preparation to the
[earlier delivery checks](priority-initial-focus.md). Escape restores the
launcher. Page and ordered samples follow dismissal.

## Results

Chromium 148.0.7778.96 and Firefox 150.0.2 ran at 320 and 1280 CSS pixels
wide, 900 high, Light with reduced motion, a super-compact original and
normal-density chooser. Each profile covers both directions between Low
and High with six changes and six repeats per direction. Page and ordered
pacing apply only to the edits inside the first opening. Burst uses three
edits with the [consumption guard](priority-consumption.md) on both sides.

| First opening | Replay | Old live value at selection key / 96 | Current live value with stale markers / 96 | Lost changes / 48 | Redundant repeats / 48 | Both lists ultimately correct / 96 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Single, page | Off | 96 | 0 | 48 | 48 | 48 |
| Single, page | Dense only | 83 | 12 | 41 | 42 | 55 |
| Single, ordered | Off | 79 | 17 | 37 | 42 | 59 |
| Single, ordered | Dense only | 82 | 13 | 41 | 41 | 55 |
| Burst, page | Off | 90 | 3 | 45 | 45 | 51 |
| Burst, page | Dense only | 80 | 14 | 38 | 42 | 58 |

In every stale case, changing back to the endpoint still shown by the
chooser produced no events and left the original at its prior value.
Repeating the original's value instead emitted input and change. Correct
final selection can therefore hide a duplicate. Chromium lost 49/72
changes with replay and Firefox lost 71/72. These counts describe the
recorded runs. They do not estimate a timing guarantee.

## Request timing

The [audit](../../../tools/cem-components/priority-immediate-reopen-report.mjs)
uses trace order and render tokens to follow the dense capture through
owner snapshot, dialog payload, request attribute and model assignment.
At admission, 84 of 288 owner tasks had yet to start, 180 had started
without delivering the new dialog payload and 24 had written that payload.
No request reached the chooser before admission or first focus.

| Interval in the 288 immediate replay runs | Request written | Request applied |
| --- | ---: | ---: |
| After first focus, before Shift on Done | 12 | 9 |
| From Shift until the selection key | 46 | 34 |
| From the selection key until Escape | 18 | 24 |
| After Escape keydown | 108 | 117 |
| Never observed | 104 | 104 |

At Shift, 279 live values were stale and nine had stale markers only.
At Home or End just four had current live, selected, active and ARIA
state. All 104 traces without a write contained a newer chooser capture.
In 21 cases a request was applied after a newer capture with the same
value. None tested a conflicting newer value at that read.

Replaying the [settled evidence](priority-value-request.md#reopening-comparison)
through this audit found 288/288 requests written and applied before
admission, with zero losses or duplicates. Without replay 155/288 settled
openings remained stale. The committed example and candidate HTML matched
across comparisons. Strict checks still include marker lag and visibility.

## Reproduction

Run from the repository root with built dependencies and Playwright
browsers. Each profile saves its raw result before asserting strict checks.
Use a fresh directory and replace `--immediate-reopen` with `--reopen`
for the settled comparison, then pass `reopen.json` to both reports.

```sh
out=$(mktemp -d)
for engine in chromium firefox; do
  for width in 320 1280; do
    for mode in single-page single-ordered burst-page; do
      group=${mode%-*}
      pace=${mode#*-}
      for arm in control dense; do
        set -- --dense-return="$group"
        if [ "$group" = burst ]; then
          set -- "$@" --consumption=guard
        fi
        if [ "$arm" = dense ]; then
          set -- "$@" --candidate=dense-replay
        fi
        path="$out/$group-$arm-$engine-$width-$pace"
        status=0
        node tools/cem-components/priority-chooser-probe.mjs "$path" \
          "$engine" "$width" keyboard 3e0a3c0c --trace-writes \
          --immediate-reopen --ps01="open-chooser-$pace" "$@" \
          > "$path.log" 2>&1 || status=$?
        echo "$status" > "$path.status"
      done
    done
  done
done
node tools/cem-components/priority-immediate-reopen-report.mjs "$out"/*/immediate-reopen.json
node tools/cem-components/priority-native-reopen-report.mjs "$out"/*/immediate-reopen.json
```

Local evidence in `dist/reports/priority-immediate-reopen-01/` separates
24 comparison profiles from two 320px single-edit replay pilots. The
48 pilot rows had 48 stale admissions, 23 lost changes and 23 redundant
repeats. All 26 profiles recorded 24 complete routes and exited 1 on
strict failures. Retained options and runtime diagnostics were clean.

## Next step

In the disposable fixture only, compare dense replay alone with the
[entry reconciliation](priority-modal-boundaries.md) applied just before
native admission. Keep queued replay active. Check first focus, every
trusted key and whether a late dense request overwrites a newer, different
chooser edit. The earlier paired experiment used a different update path.
Keep the [scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
in force. No production change is approved.
