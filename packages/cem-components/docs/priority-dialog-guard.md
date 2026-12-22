# Priority guard for newer dialog edits

The [earlier replay](priority-return-low.md) lost the original Low
click on both sides of Shift+Tab. Revision 3 Normal came from the
dialog, so the original select's existing guard for local edits did
not apply. The opt-in [fixture extension](../../../tools/cem-components/priority-original-replay.mjs)
checks the request at consumption. It leaves the existing original
capture path, chooser guard and plain scalar checks in place.

## Evidence required to suppress an older request

* The original remains an ordinary single select. Its owner and
  dialog bindings remain intact, and the chooser is still a single
  select inside the retained dialog.
* The earlier dialog capture and owner snapshot agree. The original
  received the scalar followed by its request stamp from the same
  owner render. The token must be a positive safe integer. Attempted
  and applied attributes must agree.
* The latest owner capture and event payload both identify the dialog.
  The newer revision and value agree with the owner's state. The
  earlier request conflicts with that value. Both live lists already
  hold the newer value.

The model consumes the stamp while declining the stale assignment and
its repeated scalar. The historical receipt exists only for the
synchronous replay. Neither the fixture nor its audit moves focus,
changes scheduling or modifies production code.

## Verification

Each browser exercised the three saved touch failures and 34 controlled
cases in the [model check](../../../tools/cem-components/priority-original-replay-check.mjs).
The saved cases use the last observed chooser sample before the read.
The live runs inspect the chooser directly. The model checks cover
fresh and repeated stamps, a subsequent current request, newer edits
on both lists, changed ownership, missing or inconsistent attributes,
typed and pending selections and reset. Each engine also prevented
the 32 earlier queued chooser reversals with the existing guard.

An initial version accepted a zero render token. The final fixture
checks the token and invalidates the prior stamp on a scalar write.
The four initial Firefox reports remain separate. The comparison
uses fresh Firefox profiles and Chromium profiles started after
the change.

## Live results

All eight runners exited 0. Chromium and Firefox each covered 320px
and 1280px, mouse and emulated touch, Escape and Done. All 64 original
Low clicks published one input and change pair at revision 4. The
[return audit](../../../tools/cem-components/priority-return-low-report.mjs)
found Normal at launcher focus, reverse focus, pointerdown and click
in every trial. Eight altered reports were rejected.

| First return | Guard rejections | Already consumed | Low edits captured |
| --- | ---: | ---: | ---: |
| No injection | 0 | 0 | 32/32 |
| Launcher focus | 16 | 0 | 16/16 |
| Original focus | 15 | 1 | 16/16 |

Chromium 1280px touch row 6 had applied the legitimate Low request
while revision 2 was current. Close reconciliation then restored
Normal. The identical scalar and stamp bypassed the guard on replay.
The initial audit expected a read in every injection and stopped on
that row. The revised check requires evidence of the earlier assignment,
the retained stamp and an empty replay interval for this classification.

The strict reopening audit still exits 1. All 32 queued conflicts
were refused before pointerdown. After the High click, 29 older High
reads were accepted, one natural and 28 queued. Each matched revision 5.
All 64 High clicks published once and both lists agreed with the owner
at settlement. Seven publications needed the existing marker correction.
The guard-off return audit reproduced byte for byte, including its
exit of 1. All 150 files in the two earlier manifests remained unchanged.

## Next check

Trace the separate [320px High observations](priority-return-low.md#results)
through the original list's model and worker publications. Determine
when the plain High value and the two High marker changes became
visible relative to reverse focus and the click. This guard only
handles requests with a stamp. Preserve the earlier failures and stop
before changing another guard or scheduling. PS-02 remains blocked.

## Reproduction

Use the [Low replay profiles](priority-return-low.md#reproduction) at
baseline `e70c8952` with `--guard-dialog-capture` added to each run.
Keep the initial evidence and all nonzero exits in separate files.

```bash
s=dist/reports/priority-high-correction-01
d=dist/reports/priority-dialog-guard-01
set -- "$s"/run*coarse*chromium*1280/pointer-launch.json \
  "$s"/verified/run*coarse*chromium*320/pointer-launch.json
node tools/cem-components/priority-original-replay-check.mjs \
  --guard-dialog-capture --guard-original-capture \
  dist/reports/priority-high-queue-01/run*/pointer-launch.json "$@"
node tools/cem-components/priority-return-low-report.mjs --guard-dialog-capture \
  "$@" "$d"/chromium*/pointer-launch.json "$d"/verified/firefox*/pointer-launch.json
node tools/cem-components/priority-low-reopen-report.mjs --correct-high-return \
  --trace-high-return --guard-original-capture --queue-high --replay-high=recorded \
  "$d"/chromium*/pointer-launch.json "$d"/verified/firefox*/pointer-launch.json
```
