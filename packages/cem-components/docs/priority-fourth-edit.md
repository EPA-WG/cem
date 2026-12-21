# Fourth edits during Priority chooser rollback

**A temporary rollback can permanently lose a keyboard edit.** In the
unmodified chooser, 17 of 48 page-paced endpoint returns were lost.
All 17 arrived while the chooser held the previous endpoint. The reverse
also happened. All 18 same-choice presses during rollback published a
redundant change. Every fourth key reached the focused modal chooser.

## Matched keyboard comparison

The [probe](../../../tools/cem-components/priority-open-chooser.mjs)
sets the first choice on the super-compact original and waits for native
entry and focus in the normal-density chooser. The next two choices switch
endpoints and switch back. The fourth either requests the second choice
again or repeats the third. Each profile includes six of each intent in
each direction. All keys are predetermined. No run waits for rollback,
retries a key or changes focus to help an edit land.

For example, rows 0 and 2 of the traced Chromium 320px page profile start
at Low. End publishes High and Home publishes Low. The owner still holds
Low when the chooser consumes the older High attribute.

| Fourth key | Intent | Chooser before key | Owner publication | After ordered settlement |
| --- | --- | --- | --- | --- |
| End | Change to High | High | No events, revision stays at 3 | Both lists show Low |
| Home | Keep Low | High | Input and change, revision advances from 9 to 10 | Both lists show Low |

The [single-listbox handler](../../cem-elements/src/lib/choice-select-capability.ts)
compares the requested selection with its local selection. That comparison
explains both results. The lost edit never reached the owner. The repeat
looks correct after settlement, so checking only final values misses it.

## Results

The [replay](../../../tools/cem-components/priority-fourth-report.mjs)
groups runs by the live value, selected index and selected values at
trusted keydown. It checks the first two publications, then counts events
and owner revisions up to Escape. A lost edit requires silence and both
lists still aligned with the third choice after ordered settlement. A
redundant publication requires one input/change pair and a new revision
for the unchanged owner value.

| Browser and width | Lost edits / 12 | Redundant repeats / 12 | Lost edits with tracing / 12 | Redundant repeats with tracing / 12 |
| --- | ---: | ---: | ---: | ---: |
| Chromium 320 | 4 | 5 | 9 | 12 |
| Chromium 1280 | 5 | 3 | 11 | 8 |
| Firefox 320 | 4 | 3 | 3 | 3 |
| Firefox 1280 | 4 | 7 | 3 | 3 |
| **Page schedule total** | **17** | **18** | **26** | **26** |

Without write tracing, the other 31 real edits published once and all
30 other repeats stayed silent. With tracing, the corresponding counts
were 22 and 22. Each of the 52 traced rollbacks led back to the second
choice through the [owner and dialog](priority-chooser-writes.md).
In 51 cases the attribute was already stale when written. In Chromium
320px row 18 the write was current at revision 64 and stale when consumed
at revision 65. Tracing can affect scheduling. Keep the samples separate.

| Schedule | Correct final selection / 96 | All checks passed / 96 | Correct final with tracing / 96 | All checks passed with tracing / 96 |
| --- | ---: | ---: | ---: | ---: |
| Rapid | 96 | 0 | 96 | 0 |
| Page | 79 | 17 | 70 | 12 |
| Ordered | 96 | 72 | 96 | 72 |

Rapid sends consecutive keys without a wait. Page waits on the current
page-wide render promises and two frames. Ordered additionally drains
the owner, dialog, original and chooser in sequence and waits two frames.
Only the page schedule caught a rollback at the fourth key. Rapid still
exposed marker lag and stale original selection at native return. Each
ordered comparison retained 24 High visibility failures at the first
chooser key. These controls do not establish rapid modal-entry safety.

## Reproduction

Use the existing playground build. The comparison used Chromium
148.0.7778.96 and Firefox 150.0.2, Light, reduced motion and 900 CSS
pixels of height. Run from the repository root. Each profile saves all
24 rows before the strict assertion. All 24 comparison profiles exited 1.

```sh
out=$(mktemp -d)
for arm in passive trace
do
  flag=
  if [ "$arm" = trace ]
  then
    flag=--trace-writes
  fi
  for engine in chromium firefox
  do
    for width in 320 1280
    do
      for mode in open-chooser open-chooser-page open-chooser-ordered
      do
        path="$out/$arm-$engine-$width-$mode"
        status=0
        node tools/cem-components/priority-chooser-probe.mjs "$path" \
          "$engine" "$width" keyboard 45495e83 --ps01="$mode" --fourth-edit $flag \
          > "$path.log" 2>&1 || status=$?
        echo "$status" > "$path.status"
      done
    done
  done
  node tools/cem-components/priority-fourth-report.mjs "$out"/"$arm"-*/fourth-edit.json
done
```

Local evidence is under `dist/reports/priority-fourth-edit-01/`. The
separate 48 pilot rows retain 13 lost edits and 14 redundant repeats.
The previous three-choice traces and failures remain separate.

## Next step

Compare the same sequences with a fixture-only check at scalar consumption.
Carry the producing owner revision through the dialog and reject an older
projection when the chooser reads it. Verify current writes still apply
and both loss and redundant publication disappear. Keep strict visibility,
marker and return checks. Preserve the
[scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint).
Any shared behavior change requires a separate decision.
