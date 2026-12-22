# Priority reopening after the original Low click

**The rapid click missed the dialog in all 32 attempts.** The chooser
still held Normal before entry reconciliation and showed Low at first
focus. None of the completed runs consumed the old revision 1 High
request after the original captured Low at revision 4. The two earlier
[hidden Firefox observations](priority-high-protection.md) remain open.
These results exercise entry with an outdated Normal selection. They
cannot establish safety when the High request actually arrives.

## Trace

The fixture selects High twice on the original, launches the chooser,
clicks Low twice and changes to Normal. It dismisses immediately with
Escape or Done, presses Shift+Tab and clicks Low on the original.
The second launch uses the original button coordinates. The intended
next click either changes to High or repeats Low. Each group covers
Chromium and Firefox, mouse and emulated touch, 320 and 1280 CSS px,
both dismissals and both intentions.

| Second launch and click | Before reconciliation | Low at admission and first focus | Click reached chooser | High changes | Silent Low repeats |
| --- | --- | ---: | ---: | ---: | ---: |
| Immediate, uninterrupted | Normal | 32/32 | 0/32 | 0 | 0 |
| Immediate, wait for visibility after launch | Normal | 32/32 | 32/32 | 16 | 16 |
| Settle before launch, uninterrupted | Low | 32/32 | 32/32 | 16 | 16 |

All 32 rapid pointerdowns and clicks preceded even the start of
reconciliation. Sixteen hit the original list container, twelve a div
and four the launcher. None published a selection. The strict audit
exits 1 and retains these misses even though both lists ended on Low.

The two controls separate waiting for the original update from waiting
for the dialog to appear. In both, the live value, selected index,
selected values, ARIA selection, active row and active descendant agreed
at admission. Low was visible and outlined at first list focus and at
the next delivered pointerdown. Each High change published one input
and change pair and one owner capture at revision 5. Low repeats left
revision 4 intact. These samples do not establish paint or speech timing.

One Firefox 1280px mouse trial in the visibility control failed at
settlement after Done and a new High edit. The owner, open chooser and
original live value all held High at revision 5. The original behind
the modal still marked Low as selected, active and outlined, with Low
as its active descendant. Keep this strict failure separate from the
old High request and the 32 missed clicks.

The first visibility run also recorded four Firefox five-second
timeouts under concurrent load. Both mouse profiles stopped at
calibration. Both touch profiles reached the second launcher click
without observing admission before timeout. Keep all four incomplete
runs separately. The visibility row uses the original Chromium profiles
and a separate Firefox-only run. The cause of the timeouts is unresolved.

## Next check

Replay the recorded Firefox revision 1 High request in a disposable
fixture immediately before reconciliation and after admission, before
the next edit. Confirm the request actually reaches consumption and
distinguish a hidden write from a visible or ARIA reversal. Keep missed
delivery separate. Stop before changing either guard, native readiness
or batching. PS-02 remains blocked.

## Reproduction

Use the [High protection command](priority-high-protection.md#reproduction)
with baseline `db5764e6` and add `--low-reopen` for each profile. Keep
the eight nonzero exits. In separate directories add `--observe-open`
to run only the visibility control. Keep incomplete profiles apart
and supply exactly one complete report per profile per run to the
[audit](../../../tools/cem-components/priority-low-reopen-report.mjs).

```bash
d=dist/reports/priority-low-reopen-01
node tools/cem-components/priority-low-reopen-report.mjs \
  "$d"/run*/pointer-launch.json "$d"/observed/*chromium*/pointer-launch.json \
  "$d"/isolated/*firefox*/pointer-launch.json
```
