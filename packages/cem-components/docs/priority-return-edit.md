# Immediate original clicks after Priority dismissal

This fixture extends the [dismissal trace](priority-click-return.md)
through one more trusted click. It measures the original option center
before the burst and sends the click immediately after Shift+Tab with
no intervening check, scroll, retry or settlement. Each profile crosses
Escape and Done, immediate and settled dismissal, and Normal, Low and
High on return. The settled arm waits only before dismissal.

Chromium and Firefox ran at 320 and 1280 CSS px with mouse and emulated
touch. Each sequence starts on a fresh Light page with the super-compact
original and normal-density chooser. Both request guards, scalar checks,
existing marker corrections, native defaults and batching remain intact.
The [audit](../../../tools/cem-components/priority-return-edit.mjs)
checks the post-close DOM, local click receipt, subsequent model writes,
worker publications and final selection separately.

## Results

**All 96 return clicks reached their targets. Eleven sequences had
temporary marker rollbacks on the original.** All eight delivery runners
exited 0. The strict audit exits 1. The table counts distinct sequences
in this run.

| Return choice | Trials | Owner captures on return | High marked before commit | High restored after commit |
| --- | ---: | ---: | ---: | ---: |
| Normal | 32 | 0 | 4 | 5 |
| Low | 32 | 32 | 1 | 0 |
| High | 32 | 32 | 1 | 0 |

The live value at the return click was Normal throughout. Five trials
already marked High at pointer-down. One more first marked High at
click. Four silent Normal repeats left those stale markers untouched.
The other two clicks committed their requested endpoint. In five
separate trials, High replaced Normal after the silent repeat and a
later publication restored Normal. No repeat wrote markers or emitted
input, change or an owner capture. Every endpoint change produced one
input/change pair and owner revision 4.

All eleven reversals came from applied seven-attribute High patches.
Ten matched original snapshots recorded at owner revision 1 and one
at revision 2. Dismissal reconciled against Normal at revision 3.
The [existing protection](../../../tools/cem-components/priority-dense-marker-correction.mjs)
tracks a preceding dense capture and a single newer chooser revision.
The initial dense edit here precedes edit recording and the chooser
publishes twice before close. The guard did not protect these patches.
The observations establish DOM state, not frame-by-frame paint or speech.

The audit found no original live-value reversal after the click. Both
lists settled on the intended selection in all 96 trials. Preserve
17 hidden marker failures at pre-dismissal settlement separately.
In one Firefox 320px mouse trial the closed chooser still held Normal
when the original selected Low. It applied an older High request before
receiving Low. The chooser guard requires a current local chooser edit,
so this is a separate hidden update. These findings overlap.

Earlier keyboard and pointer reports reproduced, including the eight
and thirteen prior hidden failures. All 6,829 retained files matched
their hashes. The audit rejected eleven inconsistent records and counted
an injected late live-value reversal separately.

## Decision

Test a fixture-only extension of late marker protection across verified
initial High snapshots and both chooser revisions. Require the retained
nodes, matching publication token and current owner value. Preserve
silent repeats and newer endpoint edits. Keep the hidden chooser request
separate. Stop before changing either guard or production behavior.

## Reproduction

Follow the [dismissal command](priority-click-return.md#reproduction)
with revision `8e4c8e24` and add `--return-edit` in a new directory.
Retain the eight raw delivery reports and the separate strict result.

```bash
node tools/cem-components/priority-click-report.mjs dist/reports/priority-return-click-01/*/pointer-launch.json
```
