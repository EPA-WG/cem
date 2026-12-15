# Priority dialog preparation and selection updates

**The chooser can be ready for an older selection.** The owner already
holds High while the dialog opens on Normal. A rapid return to Normal
then looks unchanged to the chooser, so it publishes nothing. The
[original lost edits](priority-second-edits.md) remain open.

The [isolated experiment](../../../tools/cem-components/priority-sequencing.mjs)
kept all 112 edits in its two-way variant, but the previous row still had
`aria-selected="true"` in all 24 first-frame samples. No production code,
demo markup, density, native selection or tooltip behavior changed.

## Where the updates diverge

1. The [select capability](../../cem-elements/src/lib/choice-select-capability.ts)
   changes its live selection and emits input and change. It suppresses both
   events for an unchanged selection.
2. In the [runtime](../../cem-elements/src/lib/cem-elements.ts),
   `writeSlicesFromEvent` updates the author's scalar Priority slice and
   revision during change. `renderInstance` batches work for a later task.
3. The [native surface](../../cem-elements/src/lib/native-surface.ts) calls
   `prepareSurfaceBody` before showing the modal. Preparation waits for
   existing work on controls inside the dialog. The author of the slice
   is outside that subtree. The peer's next value may not have arrived.
4. The author can settle before the dialog forwards the new value attribute.
   The chooser must then apply the attribute to its selection and render
   the new selected option. Each instance has its own settlement boundary.

In one Chromium trace, measured from the first pointer down, the author
captured High at 2 ms. The dialog finished preparing its children at 6 ms
and reported open at 20 ms. The click on Normal reached the chooser at
29 ms. The author settled at 63 ms, the peer attribute changed at 79 ms
and its rendered option changed at 111 ms. These timings illustrate one
ordering and do not define a safe delay.

## Isolated comparisons

Every row used the same [second-edit checks](../../../tools/cem-components/priority-second-edits.mjs),
320 CSS pixels, Light and super-compact page density with a normal-density
chooser. The table combines 12 rapid mouse sequences per browser. Each
variant also passed 24 synchronized mouse comparisons.

| Mode | What changed in the probe | Rapid mouse outcomes in Chromium and Firefox |
| --- | --- | --- |
| `trace` | Observe existing preparation | 12 lost returns to the starting choice and 12 retained third choices |
| `wait` | Await the author before ordinary preparation | 19 missed hits, 2 lost edits and 3 retained edits |
| `chain` | Await author, then dialog, then ordinary child preparation | 24 missed hits |
| `pair` | Silently copy the owner's value to the other live control on each change | 24 missed hits |
| `prime` | Set the chooser's live value after child preparation, before showing the modal | 9 published edits left the controls inconsistent and 15 persisted |
| `handoff` | Also reconcile the original after the author settles the chooser's latest revision | 24 retained edits |

Waiting for the entire chain produced agreement at opening, but the page
could still receive input before `showModal()`. Copying the selection on
every change queued a chooser render that preparation then waited for.
Both variants left the underlying page exposed. A missed hit counts as
a failure even if it happens to select the desired option on that page.

With `prime`, the second change reached the owner. A burst from Normal
to High and back can end on the same authored value it began with.
The original's live selection can still be High when there is no changed
attribute to reapply. In all nine inconsistent cases the chooser retained
the second value while the original retained the first.

## Two-way experiment and limits

The probe reads a captured Priority revision, calls the chooser's existing
silent value setter after its usual preparation and lets the native dialog
open. If the chooser publishes an edit, it waits for owner settlement and
corrects a divergent original only for the current revision. Normal render
scheduling remains asynchronous. The probe does not replay clicks or
synthesize change events.

- Both browsers retained 56 rapid and 56 synchronized edits across mouse,
  emulated touch and Home/End. Closing and reopening preserved both lists.
  The 24 rapid mouse cases above are included in the 56.
- All 64 separate same-value sequences preserved the existing single
  input/change pair from the first edit. The second selection emitted none.
- At all 56 rapid second edits the chooser's live value was current and
  the selected DOM option was stale. All 24 independent opening checks
  also failed the first-frame assertion despite the correct live value.
  These samples measure DOM state before paint. They provide no pixel or
  screen reader acceptance.
- The five focused suites passed 71 tests for select, dialog, tooltip,
  native surfaces and native selection against the unchanged runtime.

The instrumentation uses private runtime fields on a disposable page and
knows the two Priority controls and their scalar binding. It cannot infer
ownership safely for arbitrary expressions, forms or multiple selection.
The [paired Priority proposal](../../../docs/cem-paired-selection-contract.md)
requires the live value, visible marker and ARIA selection to agree before
interaction in both directions. The [PS-01 timing probe](priority-task-feasibility.md)
combined immediate hit delivery with first-frame checks under delayed
rendering. Input reached the background before the queued update. Runtime
adoption remains blocked.

## Reproduction and retained evidence

Use built dependencies and fresh directories from the repository root.
The diagnostic modes with unresolved findings exit nonzero after writing
their results. Run without shell fail-fast to collect every comparison.

```sh
out=$(mktemp -d)
probe=tools/cem-components/priority-chooser-probe.mjs
for engine in chromium firefox
do
  for mode in trace wait chain pair prime handoff
  do
    node "$probe" "$out/$engine-$mode" "$engine" 320 fine f4dd919c --second-edit --sequence="$mode"
  done
  for input in fine coarse keyboard
  do
    if [ "$input" != fine ]; then
      node "$probe" "$out/$engine-$input" "$engine" 320 "$input" f4dd919c --second-edit --sequence=handoff
    fi
    node "$probe" "$out/$engine-same-$input" "$engine" 320 "$input" f4dd919c --second-edit --sequence=handoff --same-choice
  done
  for input in fine coarse
  do
    node "$probe" "$out/$engine-open-$input" "$engine" 320 "$input" f4dd919c --immediate --sequence=handoff
  done
done
```

Local reports in `dist/reports/priority-sequencing-01/` include Chromium
`pilot-*` and `trial-*` comparisons, Firefox `check-*` comparisons,
`check-handoff-*`, `same-*`, `frame-*` and their process records.
The first Chromium priming attempt ran before any captured revision and
timed out during setup. Subsequent runs require a published revision.
The first Firefox chain run timed out awaiting the dialog on its second
sequence. The table uses the completed `repeat-chain-firefox-fine` run.
Both failed attempts remain separate. The previous 4,331 evidence files
were checked by hash.
