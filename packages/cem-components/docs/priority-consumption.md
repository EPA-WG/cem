# Checking the Priority owner's revision at chooser consumption

**The fixture guard prevented all observed fourth-edit losses and redundant
repeats.** With identical instrumentation and the guard off, 23 of 48
page-paced edits disappeared and 24 of 48 repeats published again.
Both browsers reproduced both failures at both widths. The guard kept
the expected final value in all 288 sequences. Native return, marker
timing and clipping still fail strict checks.

## What the guard tests

The [fixture](../../../tools/cem-components/priority-consumption.mjs)
runs only while recording the retained, unpaired Priority example. It
records the owner's event revision at the render snapshot and follows
that render's publication through the dialog data revision, dialog render
token and accepted chooser value write. The data revision identifies
the payload. It has a different counter from the owner's event revision.

The disposable select response uses the existing scalar probe hooks.
At consumption, both arms check whether a changed scalar has an older
producing revision and disagrees with the current owner. Only the guard
arm ignores such a read. It leaves the previous accepted attribute and
live selection intact. An older revision that agrees with the owner
still follows normal processing. Missing provenance, initialization,
typed input, value requests, pending values and mode or payload changes
cannot trigger the guard. The original list is outside its scope.

The [replay](../../../tools/cem-components/priority-consumption-report.mjs)
independently reconstructs each projection from recorded writes, checks
the owner capture and verifies the accepted attribute and live selection
after consumption. It also checks that every applicable current write
reached the real model assignment.

## Fourth-key comparison

The [existing keyboard sequences and waits](priority-fourth-edit.md)
are unchanged. Each profile sends 12 genuine endpoint returns and 12
intentional repeats after the chooser opens. The table covers the page
schedule. Counts of reads include work after the fourth key.

| Browser and width | Unguarded losses | Unguarded redundant repeats | Guarded losses / redundant repeats | Conflicting reads skipped |
| --- | ---: | ---: | ---: | ---: |
| Chromium 320 | 10 | 8 | 0 / 0 | 30 |
| Chromium 1280 | 7 | 7 | 0 / 0 | 28 |
| Firefox 320 | 5 | 6 | 0 / 0 | 23 |
| Firefox 1280 | 1 | 3 | 0 / 0 | 16 |

Of the 97 skipped reads, 95 were stale at the attribute write. Two
Chromium writes became stale later. At 1280px, row 16 wrote High at
revision 50 and read it at 51 after Low. At 320px, row 23 wrote Low at
71 and read it at 72 after High. The guard also allowed 28 changed
current attributes and 26 older matching attributes through the normal
assignment path. Timing changes which interleavings occur.

| Schedule | Expected final value, unguarded | Expected final value, guarded | All checks passed, unguarded | All checks passed, guarded |
| --- | ---: | ---: | ---: | ---: |
| Rapid | 96/96 | 96/96 | 0/96 | 0/96 |
| Page | 73/96 | 96/96 | 11/96 | 35/96 |
| Ordered | 96/96 | 96/96 | 73/96 | 72/96 |

In the guarded page runs, 39 originals already had the right live value
at launcher focus but still marked the previous choice. In the guarded
rapid runs, 48 originals still held the old live value at launcher focus.
All 96 rapid runs had stale chooser markers at the third key. Ordered
runs retained 23 unguarded and 24 guarded High clipping failures. Unguarded Firefox 320px
rapid row 8 also began with Low live and High marked. Keep the raw
opening failure even though the fourth edit succeeded.

## Current-write control

A separate check presses Home, End, Home and End on the dense original
with the dialog closed. Each trusted edit must emit one input/change
pair, advance the owner once and change the chooser's live value through
one current assignment. Both lists must agree after ordered settlement.
All 16 guarded and 16 unguarded changes passed with retained options and
focus on the original.

## Reproduction

Use the existing playground build and the committed page at
`2809d98f`. This run used Chromium 148.0.7778.96 and Firefox 150.0.2,
Light, reduced motion and 900 CSS pixels of height. The 24 fourth-key
profiles each exited 1 after saving every row. The eight current-write
profiles exited 0. Local evidence in `dist/reports/priority-consumption-01/`
includes two separate 320px guard pilots with 48 rows. Keep their raw
failures and the [earlier baseline](priority-fourth-edit.md) separate.

```sh
out=$(mktemp -d)
for arm in observe guard
do
  for engine in chromium firefox
  do
    for width in 320 1280
    do
      for mode in open-chooser open-chooser-page open-chooser-ordered open-chooser-current
      do
        path="$out/$arm-$engine-$width-$mode"
        flag=--fourth-edit
        if [ "$mode" = open-chooser-current ]
        then
          flag=
        fi
        status=0
        node tools/cem-components/priority-chooser-probe.mjs "$path" \
          "$engine" "$width" keyboard 2809d98f --ps01="$mode" --consumption="$arm" $flag \
          > "$path.log" 2>&1 || status=$?
        echo "$status" > "$path.status"
      done
    done
  done
done
node tools/cem-components/priority-fourth-report.mjs "$out"/*/fourth-edit.json
node tools/cem-components/priority-consumption-report.mjs "$out"/*/fourth-edit.json "$out"/*/current.json
```

## Next step

Check whether the original can lose a real edit immediately after
Escape and Shift+Tab. Compare an endpoint return with an intentional
repeat. Record the live value and markers at the actual key target,
then verify publication and settlement without waiting for a fault.
Keep the [scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
and rapid modal-entry failures open. This fixture establishes no shared
policy for replacement, external writes or general revision tracking.
