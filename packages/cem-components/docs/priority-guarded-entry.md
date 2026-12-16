# Guarded Priority entry with and without chooser processing

**The shortcut delivered 48/48 rapid chooser edits. Ordinary processing
delivered 24/48.** The shortcut still failed half the whole sequences.
High was selected correctly, but the last 2 CSS pixels of its row were
below the list viewport. One Chromium edit also arrived before the queued
pair update finished. PS-01 remains open.

## Results

Both runs used the property page at `461c53cf`, Light at 320 CSS pixels,
a super-compact original and a normal-density chooser. The second run
reversed profile order. Each line combines 24 Firefox and 24 Chromium
sequences.

| Setup | Processing | Chooser edit delivered | Selection fully visible before edit | Whole sequence passed |
| --- | --- | ---: | ---: | ---: |
| Rapid | Ordinary | 24/48 | 21/48 | 19/48 |
| Rapid | Shortcut | 48/48 | 24/48 | 24/48 |
| Settled Normal | Ordinary | 48/48 | 24/48 | 23/48 |
| Settled Normal | Shortcut | 48/48 | 24/48 | 24/48 |

### Delivery and queue timing

Each browser missed 12 rapid edits with ordinary processing. In all 24,
Shift+Tab arrived during the chooser's Normal render. The edit went to the
original list 21 times and Done three times. Escape preceded opening in
20 cases. All 172 sequences that returned to the launcher kept focus there
until reverse navigation.

In rapid runs the ordinary chooser was still rendering in 32/48 native
preparations. The shortcut chooser was already settled in 48/48. These are
observations under the same input sequence. We did not force identical
overlaps. Across both schedules the shortcut skipped 280 eligible processing
calls, including one superseded scalar read. The observer recorded 279
eligible calls. Each skip retained the real completion hook. All 192
native child waits resolved, all 560 queued pair updates completed and
the original option nodes survived without participant diagnostics.

Six Chromium chooser edit keys preceded pair task completion. Five were
in ordinary processing. With the shortcut, rapid row 3 in the second
Chromium run reached High 2.1 ms before task completion. The guarded
boundary had already reconciled the chooser. The delivery pass does
not remove the [scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint).

### Visible and accessible selection

Live values, indices, selected values, active descendants and ARIA-selected
rows agreed before native opening and at first modal focus in all 192
sequences. The selected outline identified the intended row. All 170
first frames observed while modal before the edit had current selection.
The other 22 had no such frame. These checks use the DOM and computed
styles. They cannot establish spoken output or physical display behavior.

The probe compares the option rectangle to the list's client area and
the viewport at modal focus, at a pre-edit frame when available and at
the edit. It allows one CSS pixel for integer client metrics. In every
shortcut High case, the selected row extended 2 CSS pixels below the list
at focus and at input. The same occurred in all 24 settled High controls
with ordinary processing. The remaining rapid ordinary cases included
21 edits before any visible sample. Those are distinct from measured
clipping. Failure categories can overlap.

## What changed in the experiment

The [previous trace](priority-entry.md) found that the chooser was still
rendering Normal when rapid Shift+Tab reached the launcher. The new
[entry probe](../../../tools/cem-components/priority-guarded-entry.mjs)
starts recording before the Normal click so the processing decision can
see the actual dialog publication, mutation batch and render request.

Both arms use the existing [guarded modal boundary](priority-modal-boundaries.md),
queued pair task, selection-only updates, scalar revision guard and metadata
exception. Ordinary processing records eligibility and renders as usual.
The [shortcut](priority-processing.md) skips only eligible processing after
the scalar and retained rows agree. Both arms still complete the render
hook and native child wait. No production files, input handlers, sizing
rules or tooltips changed.

Each 12-row profile starts with the declared Normal choice and alternates
Low and High. A trusted Home or End selects the original choice. Tab and
Enter activate the launcher. Shift+Tab moves from Done to the chooser,
where the same key should leave the selection unchanged. Escape closes
the dialog. After page settlement, Shift+Tab and the opposite key should
change the original once. The test saves any stranded dialog before cleanup.

- **Rapid** uses the existing page setup. Normal can still be in flight.
- **Settled Normal** additionally drains the pair and participant work
  before the first key and verifies both lists. Neither schedule waits
  between the first edit and Escape.
- **Delivery** requires the launcher, modal Tab and chooser edit to receive
  their intended keys. **Whole sequence** also requires correct selection,
  visibility, queued task timing, native return, reverse edit, publications,
  node identity, diagnostics and the existing guard checks.

Separate controls passed in both browsers with both processing modes.
Eight Light and forced-color samples held back a genuine label update.
The launcher stayed busy and focused until release, then the updated
label and selected High were accessible. Escape returned focus. All 48
metadata and eight superseded-value controls also passed.

## Next comparison

Test a fixture-only reveal of the selected row as the modal becomes
measurable. Use the existing [select scroll calculation](../../cem-elements/src/lib/choice-select-capability.ts)
and change only the chooser's own scroll position. Check the first
focus, visible frame, edit, ancestor scroll positions and return.
Keep the no-reveal control, both timing schedules and the scheduling
stop. No shared scrolling, sizing or timing policy is approved here.

## Reproduction

Use built dependencies and fresh paths. Collect nonzero results separately.
The gallery revision pins the page source. The probe installs runtime hooks
only in the disposable browser page.

```sh
out=$(mktemp -d)
probe=tools/cem-components/priority-chooser-probe.mjs
for browser in firefox chromium
do
  for arm in observe skip
  do
    for schedule in rapid normal
    do
      extra=
      if [ "$schedule" = normal ]; then extra=--settle-normal; fi
      node "$probe" "$out/$browser-$arm-$schedule" "$browser" 320 keyboard 461c53cf \
        --ps01=guarded-entry --scalar=guard --metadata=skip --processing="$arm" $extra
    done
    for mode in selection-views metadata-contract processing-contract
    do
      node "$probe" "$out/$browser-$arm-$mode" "$browser" 320 fine 461c53cf \
        --ps01="$mode" --scalar=guard --metadata=skip --processing="$arm"
    done
  done
done
```

Local reports are under `dist/reports/priority-guarded-entry-01/`. Replay
matched all 192 `matrix-*` and `repeat-*` rows. Every timing profile
exited nonzero. Use `controls-*` for the independent controls. Keep the
48 `pilot-*` rows separate. The pilot treated the missing owner slice
before the first edit as a failed calibration. The final check accepts
the declaration's Normal default only at revision zero with no captured
value. It also records clipping against client dimensions. Timing depends
on browser scheduling, concurrent load and the cost of measuring layout.
