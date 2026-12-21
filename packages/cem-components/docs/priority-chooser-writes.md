# Why the open Priority chooser temporarily reverts

**The chooser applies an older scalar attribute in `synchronizeModel`.**
In all 62 observed rollbacks, the owner retained the latest edit. The
dialog had prepared its previous value while that value was current.
The chooser later consumed it after the next edit had already published.
The attribute write and the change to the live selection are separate
events.

## Where the value changes

The [trace](../../../tools/cem-components/priority-chooser-writes.mjs)
follows owner captures, render requests and snapshots, synchronous
publication, host attribute writes and the actual model assignment.
The [replay](../../../tools/cem-components/priority-write-report.mjs)
matches render tokens within each host. It links the owner commit to
the dialog snapshot using the dialog's data revision, then follows the
dialog commit to the chooser's `value` attribute. The owner's event
revision is a separate counter.

For example, row 0 of the Chromium 320px page profile starts at Low.

1. End selects High. The owner captures revision 2. Owner render 8
   publishes dialog data revision 3. Dialog render 15 reads High.
2. ArrowUp selects Normal. The chooser emits input and change. The owner
   captures revision 3 and starts render 10.
3. Dialog render 15 writes High to the chooser attribute. The live value
   is still Normal at that write.
4. During [select model synchronization](../../cem-elements/src/lib/choice-select-capability.ts),
   the changed authored value requests High. Normalization returns High.
   The trace brackets `state.selection = selection` and observes Normal
   immediately before it and High immediately after it. Escape sees High.
5. Owner render 10 publishes dialog data revision 4. Dialog render 21
   writes Normal, and the next model assignment restores Normal after
   launcher focus returns. The owner remains at revision 3 throughout.

Row 8 of that profile exposes a second ordering. The dialog writes High
at revision 22, while it is current. The next edit publishes Normal at
revision 23 before the chooser reads High. The same assignment reverts
the live selection. Checking only the revision at attribute publication
would miss this ordering.

## Frequency and recovery

The page schedule waits for the current page-wide render promises and
two frames between keys. The following rows each cover 24 sequences.

| Browser and width | Already stale at write | Became stale before consumption | Recovered before Escape | Still reverted at Escape |
| --- | ---: | ---: | ---: | ---: |
| Chromium 320 | 11 | 1 | 6 | 6 |
| Chromium 1280 | 13 | 1 | 8 | 6 |
| Firefox 320 | 18 | 0 | 1 | 17 |
| Firefox 1280 | 18 | 0 | 1 | 17 |
| **Total** | **60** | **2** | **16** | **46** |

All 62 assignments consumed a changed scalar on an initialized chooser.
No payload, mode, typed-selection or value-request change explained
them. All 62 recovered through another assignment sourced from the latest
owner revision. The 46 still reverted at Escape recovered after native
focus return and before the post-close page sample. In 38 of those
samples both live values were current, but the chooser's selected row,
active row and active descendant still lagged. All 288 comparison
sequences retained both edits and converged after ordered settlement.

The rapid and ordered controls each recorded zero live rollbacks in 96
sequences. All 96 rapid sequences still had stale markers before the
third key. In 72 the original still had its starting live value at
launcher focus. Only 97/288 sequences passed every existing check.
Keep the [earlier 58 Escape failures](priority-open-chooser.md) separate.
Tracing and scheduling can affect which interleavings occur. These counts
do not estimate how often people encounter the problem.

## Scope and reproduction

Use the existing playground build and the committed Priority page from
`845843ba`. The opt-in flag adds two observations around the assignment
only in the served select module. On the disposable page, wrappers call the
existing methods synchronously and return their original results. They
do not skip writes, wait inside a render, or add pairing, replay, focus
changes or a scroll adjustment. The [open-chooser schedules](priority-open-chooser.md#isolation)
and strict interaction checks remain unchanged. Native readiness, batching,
queued updates, density, selection and supplemental tooltips are preserved.

Run from the repository root. Use a fresh output directory and capture
each exit code. The comparison used Chromium 148.0.7778.96 and Firefox
150.0.2, Light and reduced motion, with a 900 CSS pixel viewport height.

```sh
out=$(mktemp -d)
for engine in chromium firefox
do
  for width in 320 1280
  do
    for mode in open-chooser open-chooser-page open-chooser-ordered
    do
      node tools/cem-components/priority-chooser-probe.mjs \
        "$out/$engine-$width-$mode" "$engine" "$width" keyboard 845843ba --ps01="$mode" --trace-writes
      echo "$engine $width $mode $?"
    done
  done
done
node tools/cem-components/priority-open-report.mjs "$out"/*/open-chooser.json
node tools/cem-components/priority-write-report.mjs "$out"/*/open-chooser.json
```

The local traces and exit statuses are in
`dist/reports/priority-chooser-writes-01/matrix-*`. All 12 profiles
exited 1 after saving 24 rows each. Each replay witness lists zero-based
indices for the capture, owner snapshot, dialog data write, dialog
snapshot, chooser attribute write and two sides of the model assignment.
Two preliminary profiles lacked the data revision on the dialog snapshot.
Their 48 rows remain separate from the matched comparison. The earlier
480 unpaired traces also replayed independently.

## Next step

Test whether a fourth key in the still-open chooser can lose an edit.
After an endpoint and a different choice, request that endpoint again.
Compare the key's actual starting state, publication and settled result
with an intentional same-choice control. Group by observed rollback after
the run without waiting for a particular value. Keep the
[scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint),
rapid entry, original-list return lag and High clipping open. Stop before
changing how the chooser consumes attributes or how the dialog publishes.
