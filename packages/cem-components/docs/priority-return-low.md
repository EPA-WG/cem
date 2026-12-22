# Priority lost Low clicks after dismissal

Three [earlier touch failures](priority-high-correction.md) reached the
original Low option while the owner still held revision 3 Normal. The
original had consumed revision 2 Low after close reconciliation. Two
reads preceded reverse focus and one followed it. The click reached
the intended row in all three cases.

## Controlled read

The [record](../../../tools/cem-components/priority-return-low.json)
comes from the Chromium 1280px touch failure, row 2. The
[audit](../../../tools/cem-components/priority-return-low-report.mjs)
checks the source digest and exact owner capture, snapshot, value and
request stamp. It separately checks both Chromium 320px touch losses.

The disposable model reads the historical scalar and stamp once.
The original request guard derives its receipt from the recorded
publication under an isolated token. It sees the current capture,
owner, live value and retained nodes. The fixture restores the previous
receipt immediately. It writes no host attribute, forces no focus,
dispatches no click and adds no render or settlement wait.

Each profile runs four controls without Low injection. Two further
trials deliver the read at launcher focus after native dismissal,
before Shift+Tab. Two deliver it at original list focus during Shift+Tab.
Each pair covers Escape and Done. The queued High comparison only
starts on subsequent reopening, after the Low click and owner sample.
The timings isolate consumption and do not measure how often a worker
would naturally arrive in either interval.

## Results

Chromium and Firefox each ran mouse and emulated touch at 320px and
1280px. All 64 trials delivered trusted pointerdown, pointerup and click
to the original Low option. All 32 injected reads were fresh stamps.

| Delivery | Low captured | Lost Low | Markers at click |
| --- | ---: | ---: | --- |
| No injection | 32 | 0 | 32 Normal |
| Launcher focus | 0 | 16 | 15 Normal, 1 High |
| Original list focus | 0 | 16 | 15 Normal, 1 High |

Both High marker cases had a queued worker publication between the
read and pointerdown. Firefox 320px mouse row 5 and Chromium 320px
touch row 6 still had live Low. Separately, Chromium 320px touch
control row 0 consumed a plain High scalar while showing Normal.
Its Low click published successfully. Keep this mismatch open.

All eight runners and the strict audit exited 1. Eight altered reports
were rejected. All 100 previous evidence hashes matched. The existing
guard checks still prevented the 32 recorded queued reversals in each
engine.

The [original guard](../../../tools/cem-components/priority-original-replay.mjs)
recognizes the old receipt but requires the newest capture to come
from the original select. Revision 3 came from the dialog. With the
live value already reset to Normal by close reconciliation, the guard
still accepts Low. This changes the selection model without updating
the Normal markers. A trusted Low click then repeats the live value
and produces neither input nor change. The next High edit takes
revision 4. Eventual agreement on High obscures the missing edit.

## Next check

Test a fixture-only extension of the original request guard for a
verified newer dialog capture. Require the retained owner and live
original to agree with that capture. Check both timings against the
same controls, including fresh and repeated stamps, newer original
edits and unverified provenance. Keep scheduling and native defaults
unchanged. PS-02 remains blocked.

## Reproduction

Use the [correction profile](priority-high-correction.md#reproduction)
at baseline `6ea54b4d` with `--replay-return-low` added. Keep each
runner exit and raw report in a new directory. The audit exits 1 for
lost live edits and prints the affected rows separately from the saved
cases. It requires all eight profiles.

```bash
s=dist/reports/priority-high-correction-01
d=dist/reports/priority-return-low-01
node tools/cem-components/priority-return-low-report.mjs \
  "$s"/run*coarse*chromium*1280/pointer-launch.json \
  "$s"/verified/run*coarse*chromium*320/pointer-launch.json \
  "$d"/*/pointer-launch.json
```
