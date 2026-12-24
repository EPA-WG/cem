# Trusted original clicks after the deferred High read

The [model comparison](priority-scalar-handoff.md) stopped at consumption.
This experiment follows the actual original list through a trusted
pointer click, input and change, owner capture and settlement.

## Controlled setup

The [pointer fixture](../../../tools/cem-components/priority-launch-pointer.mjs)
clicks High twice on the original, waits for the owner's actual High
attribute and settles setup. The [disposable choice module](../../../tools/cem-components/priority-high-entry.mjs)
continues to present the previous Normal input for an unstamped High
read on that original until reverse focus. The worker, attributes,
selection setters and render queue run normally. This delay is an
experimental intervention. It cannot measure natural failure frequency.

The comparison waits for the dialog to be visible before choosing
Low twice and then Normal. It dismisses with Escape or Done, presses
Shift+Tab and immediately clicks High or Low on the original. There
are no waits or Playwright inspections between those edits. A passive
focusin listener releases the hold and invokes the model only if High
is still unstamped and the live original is Normal. The run ends after
the first return. Reopening has separate evidence.

The [audit](../../../tools/cem-components/priority-scalar-click-report.mjs)
checks the actual setup capture, render token, attribute write, focus
order, read and assignment, trusted hit targets, local marker mutations,
event pairs and owner revisions. A later stamped publication takes
precedence. Such a trial does not count as a guard rejection.

## Results

Chromium and Firefox ran mouse and emulated touch with the setup
handoff off and on. Each row below counts eight trials. The last column
includes clicks after newer publications superseded the held High.

| Handoff | Click | Applied High | Rejected High | Superseded | Clicks captured |
| --- | --- | ---: | ---: | ---: | ---: |
| Off | High | 7 | 0 | 1 | 1 |
| Off | Low | 7 | 0 | 1 | 8 |
| On | High | 0 | 6 | 2 | 8 |
| On | Low | 0 | 6 | 2 | 8 |

All seven High clicks following an applied stale read were silent.
The live value was High while the markers still showed Normal. The
local repeat wrote zero markers, emitted no input or change and left
the owner at revision 3 Normal. Both lists settled on Normal, hiding
the lost edit. Low still published in all seven matching controls.

With the handoff on, all 12 eligible reads were rejected. All 16
clicks produced five marker writes, one input and change pair and a
revision 4 capture. Both lists settled on the chosen value. Across
both modes six newer stamped publications prevented replay. The four
off runners and strict audit exited 1. All four on runners exited 0.
The audit also rejected 12 altered traces.

The first setup check looked for the value on the inner listbox and
timed out before replay. After correcting the locator to the select
host, rapid launcher trials included background hits. Both preliminary
sets remain separate from the visible-dialog comparison. The launcher
failure and the scheduling stop remain open. The previous model and
guard checks reproduced byte for byte and 137 prior files matched
their evidence manifests.

## Reproduction

Use separate output directories for each browser, pointer and handoff
mode. Preserve nonzero exits. Each runner executes High and Low with
both dismissal methods at 320 CSS pixels.

```bash
d=dist/reports/priority-scalar-click-01/admitted
for mode in off on; do
  extra=()
  if [ "$mode" = on ]; then extra=(--handoff-scalar); fi
  for engine in chromium firefox; do
    for pointer in fine coarse; do
      p="$d/$mode/$engine-320-$pointer"
      mkdir -p "$d/$mode"
      node tools/cem-components/priority-chooser-probe.mjs "$p" "$engine" 320 "$pointer" cafa2d44 \
        --scalar-click "${extra[@]}" --guard-dialog-capture --replay-return-low \
        --correct-high-return --trace-high-return --guard-original-capture \
        --queue-high --replay-high=recorded --observe-open --low-reopen \
        --protect-initial-high --return-edit --click-return --click-markers --launch-pointer \
        --initial-local-markers --trace-initial-dense --initial-admission \
        --owner-markers --initial-home=rapid-immediate --trace-setup --reveal-chooser \
        --trace-chooser-geometry --protect-silent-repeat --active-markers \
        --correct-repeat-markers --protect-late-markers --correct-dense-markers \
        --trace-dense-markers --second-return --trace-writes --candidate=dense-replay \
        --original-replay=guard --late-chooser=guard --reopen-scroll=reveal \
        --close-reconcile=apply --dense-scalar=guard --ps01=open-chooser-page \
        --dense-return=single --correct-markers --trace-markers --immediate-reopen \
        --reconcile-entry --guard-dense-edits >"$p.log" 2>&1
      echo $? >"$p.status"
    done
  done
done
node tools/cem-components/priority-scalar-click-report.mjs "$d"/*/*/pointer-launch.json
```

## Next check

Reconcile the [PS-01 evidence review](priority-ps01-review.md) against
the [acceptance contract](../../../docs/cem-paired-selection-contract.md#verification-and-adoption).
Separate the controlled return result from rapid launch failures,
the unreached delayed-work checks and the remaining approval decision.
Keep PS-02 blocked.
