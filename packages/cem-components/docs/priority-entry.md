# Priority keyboard delivery during dialog opening

**All 20 traced Firefox misses and three Chromium misses occurred while
the chooser was still rendering Normal.** Normal was the preceding
calibration choice. By the time Shift+Tab arrived, the launcher had
already issued its command and native preparation was waiting for the
chooser. The dialog had yet to call `showModal()`.

The [previous nine Firefox failures](priority-refocus.md#shared-runtime)
recorded key targets and modality only. These new runs reproduce the
same routes with additional evidence. They cannot establish which work
was pending in a historical trace that lacked those events.

## What delayed entry

The [entry probe](../../../tools/cem-components/priority-entry.mjs)
retains setup separately from the scored key sequence. It reuses the
[child-work observer](../../../tools/cem-components/priority-child-work.mjs)
on the unpaired gallery. Neither probe changes the returned promises,
holds a render or intercepts keyboard input. Event order distinguishes
callbacks with equal Firefox timestamps.

1. Each row clicks Normal on the original list. The usual page settlement
   samples outstanding work concurrently and waits two frames. A later
   owner update can still send Normal to the chooser.
2. The original list receives Home or End, then Tab moves to the launcher.
   Trusted Enter, click and `--cem-show` precede body preparation. In all
   23 traced misses, the chooser request observed by the native child wait
   carried `value="normal"` and the artifact and revision markers. The same
   request completed the wait. It started before the first edit in 22 cases.
   One Firefox request reached the chooser after that edit.
3. In those 23 misses the chooser was the only outstanding child at Tab.
   All were in `renderRetainedUpdate`, 21 also in `submitProcessingRender`.
   In Firefox, Tab arrived 8–16 ms after Enter and `showModal()` followed
   16–95 ms after Enter. These ranges describe the sample. They do not
   define a safe delay.
4. The next Home or End and Escape both reached the original list in 13
   Firefox and two Chromium misses. Those dialogs opened after Escape
   and remained open. In two Firefox cases the edit reached the original
   and Escape reached Done. Both keys reached Done in five Firefox cases
   and one Chromium case. No successful launcher return lost focus.

## Separate controls

The probe used the select property page at `2f675271`, Light at 320 CSS
pixels, super-compact originals and the existing normal-density chooser.
Counts measure complete keyboard routes. Scheduling and instrumentation
can change the frequency of misses.

| Profile | Firefox passed | Chromium passed |
| --- | ---: | ---: |
| Rapid gallery, no runtime hooks | 9/24 | 24/24 |
| Rapid gallery with setup and child trace | 16/36 | 33/36 |
| Settle Normal before the first key, then rapid | 24/24 | 24/24 |
| Wait for opening after Enter, no runtime hooks | 12/12 | 12/12 |
| Wait for opening after Enter, traced | 36/36 | 36/36 |

The Normal control follows the owner, dialog and chooser in order before
the first key. It verifies a settled chooser, both live values, the
chooser attribute and the single ARIA-selected Normal option. There is
no added wait between keys. The wait-for-opening control instead waits
for the dialog after Enter. Neither changes the original rapid verdicts.

**Delivery and selection agreement are independent.** In all 144 samples
that also captured live values immediately before the native call, the
original reported Low or High and the chooser still reported Normal.
This includes all 48 settled-Normal controls. These snapshots are not
first-frame paint measurements. Keep the earlier stale frames, lost
edits and [scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
open. No production behavior or acceptance criteria changed.

## Next comparison

Test the existing [guarded boundary](priority-modal-boundaries.md) and
[processing shortcut](priority-processing.md) together on this initial
entry sequence. Prior processing checks targeted reopening. Compare with
ordinary processing under the same fixture, including both overlapping
and settled Normal updates. Score keyboard delivery and live, visible
and ARIA selection independently. Preserve the queued pair task and
the native wait. Stop before changes to scheduling or input policy.

## Reproduction

Use built dependencies and fresh directories. Run profiles independently
and retain nonzero exits. The two flags apply only to the keyboard gallery.
The Normal control requires the trace and the rapid profile.

```sh
out=$(mktemp -d)
probe=tools/cem-components/priority-chooser-probe.mjs
for browser in firefox chromium
do
  for mode in focus-page focus-page-ready
  do
    node "$probe" "$out/$browser-$mode" "$browser" 320 keyboard 2f675271 --ps01="$mode"
    node "$probe" "$out/$browser-$mode-trace" "$browser" 320 keyboard 2f675271 --ps01="$mode" --trace-entry
  done
  node "$probe" "$out/$browser-normal" "$browser" 320 keyboard 2f675271 --ps01=focus-page --trace-entry --settle-normal
done
```

Local reports are under `dist/reports/priority-entry-01/`. Replay checked
288 focus summaries and 192 complete entry traces. The table uses
`baseline-*` and `repeat-*` for raw runs, `setup-*`, `comparison-*` and
`repeat-*` for traced runs. Only the last two batches captured opening
values and included the Normal control. The 24 `pilot-*` rows lacked the
start of setup work. Retain their five Firefox misses separately.
