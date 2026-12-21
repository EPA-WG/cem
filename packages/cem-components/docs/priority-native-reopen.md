# Native Priority reopening after a successful dense edit

**A stale closed chooser stayed stale through native admission, first
focus and the next selection key.** In the unmodified page-paced run,
67 of 96 choosers reopened with the wrong selection. Of 48 genuine
changes, 35 never reached the owner. Of 48 intentional repeats, 32
published again. All 29 aligned openings handled the key correctly.

## What the probe observes

The [dense return sequence](priority-dense-return.md) ends with a
genuine Home or End edit on the original. The owner captures it and
the original displays it. The [probe](../../../tools/cem-components/priority-native-reopen.mjs)
records both lists after ordered settlement, then sends Tab and Enter
regardless of whether they agree. There is no wait for a particular
selection and no retry.

The observer samples just before calling the original `showModal()`,
at opening `beforetoggle`, at the first captured focus event inside the
dialog and when the native method returns. The first focus landed on
the listbox. Focus then moved to Done. The first trusted key was Shift
on Done, followed by Tab with Shift held. After verifying listbox focus,
the probe sends Home or End and Escape. It checks the actual target,
input/change events, owner revisions, native return and both settled
lists. This tests reopening after admission, independently of rapid
activation while a dialog is still preparing.

For example, the original changes back to Low while the closed chooser
still shows High. On reopening, End requests High. The chooser considers
High unchanged and emits nothing. After settlement the owner and original
still hold Low while the chooser shows High. Home in the repeat control
publishes Low again and advances the owner's revision unnecessarily.
The [replay](../../../tools/cem-components/priority-native-reopen-report.mjs)
therefore checks the owner and original for a lost edit and reports
agreement between the lists separately.

## Comparison

The single-edit setup uses the unmodified select. The three-edit burst
uses the [fixture-only consumption guard](priority-consumption.md).
Each row covers 96 runs, balanced across direction and intent. Page
and ordered describe the wait after each initial chooser edit. Both
use the same ordered sample after the dense edit. The setups differ
in both key sequence and instrumentation.

| Setup | Stale at every reopening sample | Lost edits / 48 | Redundant repeats / 48 | Final agreement on requested value | All reopening checks passed |
| --- | ---: | ---: | ---: | ---: | ---: |
| Single, page | 67 | 35 | 32 | 61 | 17 |
| Single, ordered | 0 | 0 | 0 | 96 | 48 |
| Burst, page | 84 | 41 | 43 | 55 | 6 |
| Burst, ordered | 0 | 0 | 0 | 96 | 48 |

In all 384 runs, the chooser's live value, selected index, selected
values, active row, ARIA selection and active descendant stayed on
the same endpoint from the closed sample through the selection key.
Both browsers reproduced the failures at both widths. Every aligned
control published exactly once for an edit and stayed silent for a repeat.

The strict checks remain open. Aligned High rows had an outline but
were clipped by 2 CSS pixels at the selection key. Each ordered setup
also had 95 early page samples behind after the dense edit. The later
ordered samples agreed. No comparison row passed every check across
both the dense return and reopening.

## Write evidence

A separate traced single-edit page run saw 69 stale openings, 41 lost
edits and 28 redundant repeats. In all 69 stale cases the dialog's
render request before admission already saw the requested `value`
attribute and an older live selection. In 67 cases the dialog also
committed the expected payload before the selection key. None of the
69 rewrote the chooser value or ran a chooser render before that key.
The guarded burst showed the same split in all 84 stale openings,
including 82 with a current dialog commit before the selection key.
Native opening did not reconcile the attribute with the live selection.

## Reproduction

Use the existing playground build and committed page at `0d5be746`.
Chromium 148.0.7778.96 and Firefox 150.0.2 used Light, reduced motion
and 900 CSS pixels of height. Each profile saves 24 rows and retains
its strict exit status.

```sh
out=$(mktemp -d)
for engine in chromium firefox
do
  for width in 320 1280
  do
    for pace in page ordered
    do
      for prefix in single burst trace
      do
        case "$prefix" in
          single) set -- --dense-return=single ;;
          burst) set -- --dense-return=burst --consumption=guard ;;
          trace) [ "$pace" = page ] || continue
                 set -- --dense-return=single --trace-writes ;;
        esac
        path="$out/$prefix-$engine-$width-$pace"
        status=0
        node tools/cem-components/priority-chooser-probe.mjs "$path" \
          "$engine" "$width" keyboard 0d5be746 --ps01="open-chooser-$pace" --reopen "$@" \
          > "$path.log" 2>&1 || status=$?
        echo "$status" > "$path.status"
      done
    done
  done
done
node tools/cem-components/priority-native-reopen-report.mjs "$out"/*/reopen.json
node tools/cem-components/priority-consumption-report.mjs "$out"/burst-*/reopen.json
```

Local evidence in `dist/reports/priority-native-reopen-01/` includes
the 384 comparison rows, 96 traced rows and 48 separate pilot rows.
All 22 profiles exited 1. The pilot initially required both lists to
retain the old value to count a lost edit. The original pilot files
remain unchanged. A separate review in `pilot-loss-review.json`
identifies the 16 missed losses. The main comparisons use the corrected
owner and original check throughout.

## Next step

Test a fixture-only `value-request` tied to the successful dense edit's
owner revision. Verify that replay updates an already matching attribute's
live selection before reopening, without duplicate events or a rollback
during consecutive chooser edits. The [earlier rapid replay](priority-second-edits.md#demo-owned-alternatives)
could not recover a change that never published. Keep those failures,
rapid dense losses and the [scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
open. Stop before any shared behavior change.
