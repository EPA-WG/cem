# Consecutive edits in the shipped Priority chooser

**The unmodified chooser reproduced both stale markers and clipping.**
In all 96 rapid sequences the next key saw the new live value but the
previous selected row, active row, active descendant and outline. All
48 relative arrows still moved from the new value. High could remain
2 CSS pixels below the list viewport even with current markers.

## Isolation

The [probe](../../../tools/cem-components/priority-open-chooser.mjs)
serves the Priority page from `ff805d8a` with the existing playground
build. It uses the normal-density chooser and super-compact original.
It adds passive listeners and reads the existing owner state. It installs
no pairing, scalar guard, render shortcut, focus override or row reveal.
The normal slice bindings still publish edits.

Home or End establishes the first choice on the original. Tab and Enter
activate the launcher. The probe waits for the native dialog and uses
Shift+Tab from Done when needed. The list is focused and the starting
selection has settled before the burst. This excludes rapid entry.
The two chooser keys use the [previous eight cases](priority-consecutive.md#what-the-third-key-distinguishes),
three times each per profile. The third key overall is the second key
inside the chooser. Escape follows it.

- **Rapid** sends the two chooser keys and Escape without a wait.
- **Page** waits after each chooser edit for the page's current instance
  promises in parallel and then two animation frames.
- **Ordered** adds a wait after each page sample for the owner, dialog,
  original and chooser in that order, then two frames. This lets the
  probe observe child work scheduled by the parent. The runtime's
  [settlement method](../../cem-elements/src/lib/cem-elements.ts)
  takes one instance at a time.

All three schedules record the original at native close and launcher
focus, then take both page and ordered samples after Escape. No schedule
waits for a preferred value or replays a key. The extra waits are
diagnostic controls only.

## Results

All 288 sequences delivered both trusted keys to the chooser. Each edit
produced one input followed by one change with the expected live value
and advanced the owner's revision once. Focus returned to the launcher.
Both lists agreed with the owner in every final ordered sample.

| Observation | Rapid | Page | Ordered |
| --- | ---: | ---: | ---: |
| Sequences | 96 | 96 | 96 |
| Stale chooser markers before third key | 96 | 0 | 0 |
| Stale chooser markers at Escape | 72 | 61 | 0 |
| Chooser live value reverted at Escape | 0 | 58 | 0 |
| Original disagreed at close and launcher focus | 72 | 48 | 0 |
| Disagreement after the post-close page wait | 0 | 41 | 0 |
| All strict checks passed | 0 | 24 | 73 |

**Rapid editing.** In all 72 sequences ending on a different value from
the starting choice, the original still had its starting live value at
launcher focus. The other 24 returned to the starting choice. Agreement
there cannot establish that the original processed the intervening edit.
This is a failure of the [return requirement](../../../docs/cem-paired-selection-contract.md#revision-and-interaction-boundaries)
even though the final values converged.

**Temporary live-value rollback.** In 41 Chromium and 17 Firefox page
sequences, the last change event carried the third choice. At Escape the
owner still held that choice, but the chooser's live value had reverted
to the second choice. The 48 original-list disagreements at focus return
had a different signature. Its live value was current while the rendered
selection lagged. The traces do not identify the writer responsible for
the rollback. No edit was lost at the final ordered sample.

**Visibility.** High was clipped by 2 CSS pixels at the first chooser key
in 48 rapid, 23 page and 23 ordered sequences. In the 23 ordered cases
the list had a zero scroll offset. The other 25 ordered High starts had
a 2-pixel offset and were visible. Rapid editing also clipped High in
24 third-key and 36 Escape samples. The page schedule clipped it in
23 Escape samples. These are overlapping observations. The checks compare
option rectangles with the list client area and viewport, allowing one
CSS pixel for rounded client dimensions. They cannot establish physical
paint or spoken output.

## Next step

Trace the temporary live-value rollback in the unpaired chooser. Follow
one changed revision from its input and change through owner publication,
dialog projection and chooser model consumption. Identify which write
restores the previous choice and when it recovers. Keep original-list
return lag, High clipping, rapid entry and the [scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
separate. Stop before changing synchronization, native input or rendering.

## Reproduction and evidence

Run from the repository root with the playground build. Each command
needs a fresh output directory. The comparison used Chromium 148.0.7778.96
and Firefox 150.0.2, Light, reduced motion, and 320 × 900 and 1280 × 900
CSS pixels. Capture exit codes independently.

```sh
out=$(mktemp -d)
for engine in chromium firefox
do
  for width in 320 1280
  do
    for mode in open-chooser open-chooser-page open-chooser-ordered
    do
      node tools/cem-components/priority-chooser-probe.mjs \
        "$out/$engine-$width-$mode" "$engine" "$width" keyboard ff805d8a --ps01="$mode"
      echo "$engine $width $mode $?"
    done
  done
done
node tools/cem-components/priority-open-report.mjs "$out"/*/open-chooser.json
```

All 12 comparison profiles exited 1 after saving their 24 rows. The
[offline report](../../../tools/cem-components/priority-open-report.mjs)
replays the failures. The local logs, exit statuses and traces are in
`dist/reports/priority-open-chooser-01/compare-*`. The eight earlier
`matrix-*` profiles only took a page sample after closing. They remain
separate, including 33 disagreements in the 96 preliminary page-paced
sequences. The comparison adds an ordered follow-up and retains the
original page verdict. All 480 traces were independently checked.
