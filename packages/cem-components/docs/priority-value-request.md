# Replaying published dense Priority edits

**All 288 fixture reopenings with dense-only replay agreed at admission,
first focus and the next selection key.** Every real edit published once
and every intentional repeat stayed silent. This result depends on a
successful dense publication and the ordered wait before reopening.
At the earlier page sample, 86 choosers still had an old live value and
197 more had stale markers.

## Fixture boundary

The [disposable page variant](../../../tools/cem-components/priority-second-edits.mjs)
adds `value-request` to the retained chooser. It uses the Priority
owner's event revision only when the event binding's current target is
`cem-select` (the original). Chooser changes reach the owner through
`cem-dialog` and supply no request. The expression checks that the tag
exists before comparing it with a string.

The [request audit](../../../tools/cem-components/priority-value-request-report.mjs)
matches the owner capture to its render, dialog data revision, dialog
snapshot, request write and model assignment. Each of the 288 dense
changes caused one request and corrected the chooser's live value.
In 134 cases the dialog did not need to write the value attribute
again. In 112 cases the scalar also equalled the previously accepted
value. Those checks measure different things, since the
[fixture consumption guard](priority-consumption.md) can reject a read
after an attribute write. No chooser edit triggered a new request.

The experiment uses the existing native dialog, retained rows, keyboard
route and queued rendering. It changes no application markup, runtime,
readiness checks, selection defaults, density or supplemental tooltip.

## Reopening comparison

Each arm uses the [native reopening sequence](priority-native-reopen.md).
The single setup makes one chooser edit. The burst makes three with the
fixture guard on both sides of the comparison. The page and ordered
schedules pace edits inside the first opening. Every run then makes a
genuine dense edit after Escape and Shift+Tab, samples page settlement
and waits for ordered settlement before opening again.

| Setup | Replay | Stale at admission / 96 | Lost edits / 48 | Redundant repeats / 48 | Correct final selections / 96 |
| --- | --- | ---: | ---: | ---: | ---: |
| Single, page | Off | 72 | 37 | 35 | 59 |
| Single, page | Dense only | 0 | 0 | 0 | 96 |
| Single, ordered | Off | 0 | 0 | 0 | 96 |
| Single, ordered | Dense only | 0 | 0 | 0 | 96 |
| Guarded burst, page | Off | 83 | 41 | 42 | 55 |
| Guarded burst, page | Dense only | 0 | 0 | 0 | 96 |

None of the 288 replay sequences passed every strict check across both
openings. Preserve the early samples above, selection lag on return and
the 144 High rows clipped by 2 CSS pixels at the reopened key.

## Consecutive edits

The separate [fourth-key check](priority-fourth-edit.md) uses the page
schedule and keeps the chooser open. The last key requests a real
endpoint change in 48 cases and repeats the current choice in 48.
The rollback count includes every model assignment that changes live
selection away from the owner's value, even if it recovers before a key.

| Guard | Replay | Rollback writes | Lost edits | Redundant repeats | Correct final selections / 96 | All checks passed / 96 |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Off | Off | 69 | 32 | 25 | 64 | 12 |
| Off | Dense only | 71 | 24 | 30 | 72 | 10 |
| On | Off | 0 | 0 | 0 | 96 | 26 |
| On | Dense only | 0 | 0 | 0 | 96 | 25 |

Dense replay cannot protect a still-open chooser from stale reads.
The combined fixture skipped 109 conflicting reads during consecutive
edits and 139 during the reopening burst setup. Timing affects how
many stale reads occur. The guarded fourth-key replay retained 47
original-list return failures, 24 High visibility failures and one
Firefox 320px opening with High live and Low marked. These observations
can overlap. The [earlier rapid edit losses](priority-dense-return.md)
remain open because an unpublished edit has no owner revision to replay.

## Reproduction

Use the existing build and committed page at `6d0d9603`. The comparison
ran Chromium 148.0.7778.96 and Firefox 150.0.2 in Light with reduced
motion and 900 CSS pixels of height. All arms use the same write tracing.

```sh
out=$(mktemp -d)
for engine in chromium firefox
do
  for width in 320 1280
  do
    for arm in control dense
    do
      for group in single burst fourth guard-fourth
      do
        for pace in page ordered
        do
          if [ "$pace" = ordered ] && [ "$group" != single ]
          then
            continue
          fi
          case "$group" in
            single) set -- --reopen --dense-return=single ;;
            burst) set -- --reopen --dense-return=burst --consumption=guard ;;
            fourth) set -- --fourth-edit ;;
            guard-fourth) set -- --fourth-edit --consumption=guard ;;
          esac
          if [ "$arm" = dense ]
          then
            set -- "$@" --candidate=dense-replay
          fi
          path="$out/$group-$arm-$engine-$width-$pace"
          status=0
          node tools/cem-components/priority-chooser-probe.mjs "$path" \
            "$engine" "$width" keyboard 6d0d9603 --ps01="open-chooser-$pace" \
            --trace-writes "$@" > "$path.log" 2>&1 || status=$?
          echo "$status" > "$path.status"
        done
      done
    done
  done
done
node tools/cem-components/priority-value-request-report.mjs "$out"/*/reopen.json "$out"/*/fourth-edit.json
node tools/cem-components/priority-native-reopen-report.mjs "$out"/*/reopen.json
node tools/cem-components/priority-fourth-report.mjs "$out"/*/fourth-edit.json
node tools/cem-components/priority-consumption-report.mjs "$out"/burst-*/reopen.json "$out"/guard-fourth-*/fourth-edit.json
```

Local evidence under `dist/reports/priority-value-request-01/` keeps 960
comparison rows separate from two 48-row pilots. The initial pilot
compared a missing target with a string before the first event, producing
a CEM-QL type error. The corrected pilot and all comparison rows had no
diagnostics. All 44 profiles saved their 24 rows and exited 1 on strict
checks. No earlier evidence was replaced.

## Next step

Test immediate Tab and Enter after a successful dense edit, without the
page or ordered wait before reopening. Record whether the request reaches
the chooser before native admission, first focus and the next trusted key.
Compare with the settled controls. Keep the
[scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
open and stop before changing shared behavior.
