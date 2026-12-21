# Dense Priority edits immediately after Escape and Shift+Tab

**The original list can lose a real edit even when native focus returns
correctly.** In the unmodified rapid run, 47 of 48 endpoint changes went
silent and 46 of 48 intentional repeats published again. The guarded
three-edit run independently gave the same counts. Every key reached
the intended list. The stale live value at keydown predicted both errors.

## Keyboard route

The [probe](../../../tools/cem-components/priority-open-chooser.mjs)
sets Low or High on the dense original and settles native modal entry.
The single-edit profile chooses the opposite endpoint once. The burst
chooses the opposite, returns to the starting value, then chooses the
opposite again. Only the burst uses the [fixture guard](priority-consumption.md)
on chooser reads. It leaves the original untouched. The two profiles
have different prefixes and instrumentation, so their counts cannot
measure the isolated effect of the guard.

Escape, Shift+Tab and the dense key run back to back in every profile.
No locator action, retry or wait intervenes. A genuine change requests
the starting endpoint. A repeat requests the last chooser value.
Each browser and width runs six of each intent in each direction.

For example, start at Low, choose High and dismiss the dialog. The
owner has High but the original still has Low. Home reaches that list
and asks for Low. The local selection already says Low, so no events
fire. High later wins on both lists. In the repeat control, End asks
for High and the original emits input and change for the owner's existing
value. Its final value alone would conceal the duplicate publication.

## Results

Each row covers 96 sequences in Chromium and Firefox at 320 and 1280
CSS pixels. The [three schedules](priority-consumption.md#fourth-key-comparison)
control the waits after chooser edits, including the last edit before
Escape. Rapid has no wait. Page samples the current render promises
and two frames. Ordered also drains the owner, dialog, original and
chooser in sequence and waits two frames.

| Prefix and schedule | Stale live at dense key | Only markers stale | Lost edits / 48 | Redundant repeats / 48 | Closed chooser behind after publication | Both lists correct after settlement | All checks passed |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Single rapid | 93 | 3 | 47 | 46 | 1 | 48 | 0 |
| Single page | 0 | 57 | 0 | 0 | 24 | 72 | 7 |
| Single ordered | 0 | 0 | 0 | 0 | 0 | 96 | 49 |
| Burst rapid | 93 | 3 | 47 | 46 | 1 | 48 | 0 |
| Burst page | 0 | 47 | 0 | 0 | 36 | 60 | 8 |
| Burst ordered | 0 | 0 | 0 | 0 | 0 | 96 | 49 |

The [replay](../../../tools/cem-components/priority-dense-return-report.mjs)
checks trusted chooser keys and publications, native closing, launcher
focus, reverse Tab, the dense listbox target and its keyup. It keeps
the live value, selected index and values separate from the selected,
active and active-descendant markers. A lost edit requires no events,
no owner revision change and both lists settled on the previous choice.
Marker lag alone never suppressed an edit or caused a redundant repeat.
Both ordered runs retained 47 failures at the first page sample after
the dense key. All 47 in each run recovered during ordered settlement.

In the 93 stale rapid burst cases, ten dense keys arrived before the
owner started rendering the last chooser edit. Another 82 arrived after
that work began but before the original's value attribute write. One
arrived after the write while the original still had its old live value.
Keep the [scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
open. This experiment adds no synchronous update or input delay.

## Successful dense edits with a stale closed chooser

The owner and original kept these edits. The closed chooser still had
the previous live and marked selection after ordered settlement.

- A separate traced single-edit page run saw 34 such cases in 96
  sequences. In all 34 the final dialog commit already saw the expected
  chooser attribute. It made no value write and the chooser did not
  render again. Keep this sample separate from the 24 uninstrumented
  page failures.
- Of the 36 burst page mismatches, 24 followed that same path. In the
  other 12 the dialog wrote the expected value. The chooser read a
  current revision but the scalar equalled its previously accepted
  attribute. No model assignment followed. The one rapid burst
  mismatch also had no value write.

## Reproduction

Use the existing playground build and the committed page at `9c23e8b0`.
The run used Chromium 148.0.7778.96 and Firefox 150.0.2 with Light,
reduced motion and 900 CSS pixels of height. Use a fresh directory.

```sh
out=$(mktemp -d)
for engine in chromium firefox
do
  for width in 320 1280
  do
    for mode in open-chooser open-chooser-page open-chooser-ordered
    do
      for prefix in single burst trace
      do
        case "$prefix" in
          single) set -- --dense-return=single ;;
          burst) set -- --dense-return=burst --consumption=guard ;;
          trace) [ "$mode" = open-chooser-page ] || continue
                 set -- --dense-return=single --trace-writes ;;
        esac
        path="$out/$prefix-$engine-$width-$mode"
        status=0
        node tools/cem-components/priority-chooser-probe.mjs "$path" \
          "$engine" "$width" keyboard 9c23e8b0 --ps01="$mode" "$@" \
          > "$path.log" 2>&1 || status=$?
        echo "$status" > "$path.status"
      done
    done
  done
done
node tools/cem-components/priority-dense-return-report.mjs "$out"/*/dense-return.json
node tools/cem-components/priority-consumption-report.mjs "$out"/burst-*/dense-return.json
```

Local evidence under `dist/reports/priority-dense-return-01/` retains
576 comparison sequences, 96 additional traced sequences and two
separate 320px rapid pilots with 24 losses and 24 duplicates in 48 rows.
All 30 profiles saved their 24 rows and exited 1 on strict checks.

## Next step

Test whether a successfully published dense choice is still missing
at the next native opening. Record chooser state at admission, first
focus and the next trusted key. Compare with already aligned controls
without conditioning input on the fault. Keep the rapid dense losses
open separately. Stop before changing shared selection or scheduling.
