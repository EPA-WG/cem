# Guarding late Priority requests through the dialog

The [original replay experiment](priority-original-replay.md) found 14
temporary reversals in the other direction. A queued edit from the dense
original could reach the chooser after a newer chooser edit. In the new
fixture the guard runs when the chooser reads the request. The dialog can
still publish the older revision, and native key handling continues as usual.

## How the fixture proves the source

The [fixture](../../../tools/cem-components/priority-late-chooser.mjs)
follows a request through two independently queued renders.

1. Match a captured dense event to the owner snapshot by revision and value.
   Keep the owner render token.
2. Match that token to the owner's actual payload revision write on the
   dialog. This counter is independent of the Priority event revision.
3. Match the dialog snapshot by payload revision, scalar and request.
   Keep its own render token through the chooser request write.
4. At consumption, require the original scalar and request revision. Skip
   the assignment only if a later chooser capture, the owner's latest
   event and slice, and the chooser's live value agree on a different value.

The guard requires the same retained controls and owner bindings, an
initialized single selection outside a form, unchanged mode and payload,
and no typed or pending selection. It preserves the consumed request
revision and rechecks a repeated scalar read. The original guard remains
enabled in both arms. Observe records the same evidence and allows the
normal assignment. The [audit](../../../tools/cem-components/priority-late-chooser-audit.mjs)
checks both publications, the first read, the assignment or silent slice
update, and subsequent scalar reversals.

Only the disposable probe response changes. The shipped demo and runtime,
native selection, focus, dismissal and return, queued updates, batching,
readiness checks, supplemental tooltips and densities remain unchanged.

## Keyboard comparison

Chromium 148.0.7778.96 and Firefox 150.0.2 used Light, reduced motion, a
900px viewport height, the super-compact original and normal-density chooser.
Reused pages ran at 320 and 1280 CSS pixels wide. Fresh pages reloaded at
320px before each trial. The first edit retains the existing page wait.
Escape, Shift+Tab, the dense edit, Tab and Enter run without a settlement
wait. After native visibility and listbox focus checks the probe presses
Home or End and immediately presses Escape. Separate open-dialog controls
wait for publication before that last Escape.

| Route | Trials | No request write | Current reads | Late reads | Skipped | Reversals | High clipped at edit |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Reused, observe | 96 | 38 | 56 | 2 | 0 | 2 | 45 |
| Reused, guard | 96 | 35 | 56 | 5 | 5 | 0 | 44 |
| Fresh, guard | 48 | 21 | 25 | 2 | 2 | 0 | 23 |
| Open-dialog control, guard | 96 | 24 | 51 | 21 | 21 | 0 | 48 |

**All seven conflicts on the rapid guarded route and 21 in the open-dialog
controls preserved the newer edit.** Chromium reached 18 guarded conflicts
and Firefox reached ten. Six request attributes arrived before the newer
edit and 22 afterward. In 23 cases the incoming scalar matched the previous
authored scalar. The request revision alone could trigger the stale assignment.
All 132 current reads in guarded runs proceeded normally. Every written
request was consumed. No guarded request or later scalar reversed either list.

All 28 skips led to a silent update with the newer value, followed by the
existing [marker correction](priority-marker-correction.md). Both unguarded
reversals recovered. The timing samples differ between arms, so compare
the outcome of each observed conflict separately from its frequency.

Every native route reached the intended listbox. All 168 changed endpoints
published once, and all 168 repeats stayed silent. Both lists agreed after
ordered settlement in 336/336 trials. The chooser also agreed in all 96
open-dialog samples after publication. Retained nodes survived, with no
page errors or runtime diagnostics.

**Strict acceptance stays open.** All 336 closed samples were stale before
entry reconciliation. The chooser aligned from admission through the next
edit, but High was clipped at that key in 160 of 168 High trials. Low was
fully visible in all 168. Earlier launcher and dense-key selection mismatches
remain recorded, along with one page-wait mismatch in the observation arm.
All 14 profiles returned 1 on the original strict assertions.

## Controlled checks and previous failures

The [model checks](../../../tools/cem-components/priority-original-replay-check.mjs)
passed 18 chooser and 11 original cases per browser. Controls include
publication on either side of the newer edit, repeated scalar reads, equal
authored values, mismatched render tokens or payload, a detached chooser,
and pending or typed selections.

Separately, replaying recorded metadata up to each earlier request read
identified all 11 Chromium and three Firefox reversals among 153 reads.
The other 139 reads proceeded. This exercises the decision on historical
inputs only. The original browser failures and subsequent timelines stand.

## Reproduction

Use existing browser builds and a new directory. The optional historical
arguments to the model checks require the prior local reports. Omit them
to run only the controlled cases.

```sh
out=$(mktemp -d)
node tools/cem-components/priority-original-replay-check.mjs \
  dist/reports/priority-original-replay-01/{reuse,fresh}-*/immediate-reopen.json
for engine in chromium firefox; do
  for width in 320 1280; do
    for profile in reuse-observe reuse-guard open-guard fresh-guard; do
      if [ "$profile-$width" = fresh-guard-1280 ]; then continue; fi
      set --
      case "$profile" in
        fresh-*) set -- --fresh-reopen ;;
        open-*) set -- --inspect-open ;;
      esac
      path="$out/$profile-$engine-$width"
      status=0
      node tools/cem-components/priority-chooser-probe.mjs "$path" "$engine" \
        "$width" keyboard 617cd842 --ps01=open-chooser-page --dense-return=single \
        --trace-writes --candidate=dense-replay --original-replay=guard \
        --late-chooser="${profile#*-}" --correct-markers --trace-markers \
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

Local evidence is under `dist/reports/priority-late-chooser-01/`. All
earlier evidence and reports remain unchanged.

## Next step

Test the [list-only reveal](priority-entry-scroll.md) at first native focus
on immediate reopening after entry reconciliation. The earlier test covered
initial entry. Verify High and Low at the next key and record ancestor
scroll positions. Retain both request guards, marker checks and native
timing. Stop before shared changes or a scrolling policy decision.
