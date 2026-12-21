# Guarding plain Priority values after native return

The [close comparison](priority-close-reconcile.md) found two Chromium
reversals after focus returned to the launcher. An older dense value had
already reached the attribute. The model consumed it after a newer chooser
edit and after closing reconciliation. Neither request guard applies when
`value-request` is absent.

## Fixture boundary

The [fixture](../../../tools/cem-components/priority-late-chooser.mjs)
matches the dense event capture to the owner's snapshot and render token,
then checks the actual value written by that publication. The
[disposable choice module](../../../tools/cem-components/priority-original-replay.mjs)
checks a changed plain scalar when the original reads it.

- Observe records the decision and lets the normal assignment run.
- Guard skips only a proven older scalar that would reverse the current
  live value. The latest chooser capture, owner event and slice, and
  original's live selection must agree. If only the owner has advanced,
  the original still receives the ordinary assignment.
- Both retained bindings and nodes must remain valid. Initialization,
  changed mode or payload, typed or pending selection, multiple selection,
  form association and value requests are outside the exception.

A skip preserves the previous authored scalar. The
[audit](../../../tools/cem-components/priority-dense-scalar-audit.mjs)
reconstructs the write from the trace and checks for a decision on the
dense render, even when the assignment disappears. It verifies the silent
slice update and the subsequent current request. Accepted plain values
must reach the normal model assignment.

The shipped demo and runtime stay unchanged. The experiment retains
native readiness and focus return, both request guards, closing
reconciliation, cancellation, marker checks, list-only reveal, queued
updates, event batching, selection, supplemental tooltips and densities.

## Browser results

Chromium 148.0.7778.96 and Firefox 150.0.2 ran in Light at 900px height
with reduced motion. Reused pages cover 320 and 1280 CSS pixels wide.
Fresh pages reload for each trial at 320px. The first chooser edit uses
the existing page wait. Escape, Shift+Tab, the dense edit, Tab and Enter
then run without settlement. Native readiness precedes the next selection.
The veto control cancels once on each opening, repeats the endpoint and
retries Escape. Open-dialog controls wait for publication before the final
Escape. All other routes press Escape immediately after the reopened edit.

**One live guarded read reached the reversal window. It preserved Low.**
In reused Chromium at 320px, trial 13 (zero-based), the original received
High at revision 42. The chooser committed Low at revision 43. The dense
model read High after the launcher regained focus. It kept Low, published
a silent slice update and accepted the subsequent revision 43 request.

| Route | Trials | Current | Owner ahead, live still old | Reversal risk | No plain read | Skips | Reversals |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Reused, observe | 96 | 86 | 6 | 2 | 2 | 0 | 2 |
| Reused, guard | 96 | 91 | 3 | 1 | 1 | 1 | 0 |
| Fresh, guard | 48 | 43 | 4 | 0 | 1 | 0 | 0 |
| Veto, guard | 96 | 88 | 7 | 0 | 1 | 0 | 0 |
| Open-dialog control, guard | 96 | 80 | 12 | 0 | 4 | 0 | 0 |

All 302 current guarded reads and 26 where only the owner had advanced
followed normal processing. In the observation arm, Chromium at 320px
temporarily reversed High and Low once each after return. Both recovered
before the page-wait sample. Firefox never reached a live reversal window.
The runs establish the outcome for the observed cases only.

Across all 432 routes, both launcher returns and immediate reverse
navigation showed the expected dense selection. All 192 vetoes kept the
modal usable. All 216 reopened changes published once, all 216 repeats
were silent, and the chooser request guard skipped 49 conflicts. Both
lists agreed at ordered settlement. Retained nodes survived without page
errors or runtime diagnostics.

**Strict acceptance remains open.** All 18 profiles exited 1. Each closed
chooser sample was stale before entry reconciliation. There were 48
clipped initial selections. The list-only reveal kept every reopened
selection visible. Earlier raw failures remain unchanged.

## Historical and controlled checks

The [controlled model checks](../../../tools/cem-components/priority-dense-scalar-check.mjs)
replayed the earlier metadata and model state up to each plain read.
Guarding the two Chromium reversals preserved Low. The other 414 reads
proceeded normally, including 31 where the owner had advanced but the
original still held the older value. This replay tests the decision only.
The historical browser failures remain intact.

Nineteen additional controls per engine exercise both endpoints, writes
before and after capture, repeated reads, current and equal values, bad
provenance, mismatched owner state, typed and pending values,
requests and detachment. Both existing sets of request controls also pass.

## Reproduction

Use existing browser builds and a new directory. The optional arguments
to the model checks read prior local profiles. Omit them to run just the
controlled cases.

```sh
out=$(mktemp -d)
node tools/cem-components/priority-original-replay-check.mjs \
  dist/reports/priority-close-reconcile-01/*/immediate-reopen.json \
  dist/reports/priority-original-replay-01/{reuse,fresh}-*/immediate-reopen.json
for engine in chromium firefox; do
  for width in 320 1280; do
    for profile in reuse-observe reuse-guard veto-guard fresh-guard open-guard; do
      if [ "$profile-$width" = fresh-guard-1280 ]; then continue; fi
      close=apply
      set --
      case "$profile" in
        veto-*) close=veto ;;
        fresh-*) set -- --fresh-reopen ;;
        open-*) set -- --inspect-open ;;
      esac
      path="$out/$profile-$engine-$width"
      status=0
      node tools/cem-components/priority-chooser-probe.mjs "$path" "$engine" \
        "$width" keyboard bf8a57fa --ps01=open-chooser-page --dense-return=single \
        --trace-writes --candidate=dense-replay --original-replay=guard \
        --late-chooser=guard --reopen-scroll=reveal --close-reconcile="$close" \
        --dense-scalar="${profile#*-}" --correct-markers --trace-markers \
        --immediate-reopen --reconcile-entry "$@" > "$path.log" 2>&1 || status=$?
      echo "$status" > "$path.status"
    done
  done
done
node tools/cem-components/priority-immediate-reopen-report.mjs \
  --entry-audit "$out"/*/immediate-reopen.json
node tools/cem-components/priority-original-replay-report.mjs "$out"/*/immediate-reopen.json
node tools/cem-components/priority-native-reopen-report.mjs "$out"/*/immediate-reopen.json
```

Local evidence is under `dist/reports/priority-dense-scalar-01/`.

## Next step

Test immediate Shift+Tab and a dense edit after the **second** Escape.
Compare a real endpoint change with a deliberate repeat before any
settlement wait. Verify key delivery, live selection and markers at the
key, publication count and final agreement. Keep both request guards and
compare the plain scalar guard on and off. Stop before shared changes or
[scheduling decisions](../../../docs/cem-paired-selection-contract.md#scheduling-constraint).
