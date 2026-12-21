# Immediate Priority edits after the second Escape

This fixture extends the [plain scalar comparison](priority-dense-scalar.md).
The shipped demo, runtime and styles are unchanged. Both request guards,
entry and close reconciliation, chooser marker correction and list-only
reveal stay enabled. Native selection, focus return, ordinary event batching,
queued rendering, supplemental tooltips and super-compact sizing stay intact.

## Keyboard route

Each trial starts on Low or High. Choose the opposite endpoint in the
dialog, use the existing page wait, then press Escape, Shift+Tab and the
original endpoint key. Immediately reopen with Tab and Enter. Wait for
native visibility and list focus, using Shift+Tab if Done received focus.
Change or repeat the reopened choice, then press Escape, Shift+Tab and Home
or End without a settlement wait or locator action between those keys.
Veto profiles cancel the first Escape on each opening, repeat the choice
and retry Escape. The rejected close must leave focus and selection intact
without publishing or reconciling.

The [last key](../../../tools/cem-components/priority-second-return.mjs)
is fixed before reopening. Each profile crosses the chooser's change or
repeat with a dense change or repeat, six trials per combination, evenly
split by starting endpoint. A change requires one input/change pair and
one revision. A repeat requires silence and an unchanged revision.

The [audit](../../../tools/cem-components/priority-second-return-report.mjs)
checks the two native returns separately. It compares live values, selected
indices and values, selected and active markers, ARIA descendants, visibility
and outline at the final key. It retains the first page sample separately
from the ordered owner, dialog, original and chooser drain plus two frames.
Final agreement requires the intended revision, owner and both selections.

## Results

Chromium 148.0.7778.96 and Firefox 150.0.2 ran 480 trials on the Light
theme with reduced motion. Reused documents covered 320 and 1280 CSS px
with ordinary and vetoed closes. Fresh documents covered 320 CSS px.
Each mode had ten profiles of 24 trials.

| Plain scalar guard | Changes published once | Silent repeats | Aligned at dense key | Page agreement | Settled agreement |
| --- | ---: | ---: | ---: | ---: | ---: |
| Off | 120/120 | 119/120 | 236/240 | 130/240 | 171/240 |
| On | 120/120 | 120/120 | 233/240 | 133/240 | 176/240 |

All 960 admitted closes returned to the launcher with the expected dense
selection. All 384 vetoes preserved the modal route. The list alone moved
on 238 reopenings. Ancestor and page offsets held throughout all 480.
The reopened choice and the final dense key reached the intended lists
in every trial. At dense focus seven selections had stale markers and one
had a stale live value. At keydown ten had stale markers and the wrong
outline, and one had a stale live value.

### Three conflicts after a chooser change

All three occurred in Chromium. With the scalar guard off, trial 13
(zero-based) of `veto-observe-chromium-1280` returned Low at revision 51.
Between Shift and Tab, the original consumed High from revision 50. Home
then published Low again at revision 52. The extra event pair and revision
remain failures even though both live values settled on Low.

The guard skipped both qualifying writes it encountered. In
`veto-guard-chromium-1280` trial 4 the current chooser request followed.
In `fresh-guard-chromium-320` trial 17 the next dense edit superseded that
request. Its High value matched the older scalar, which the model then
accepted at the current revision. These are independent timing samples.
Neither mode guarantees a particular interleaving.

### Four reversals after a dense change

After a chooser repeat and a real dense change, the original sometimes
consumed its own earlier scalar after the newer edit. All four Chromium
reversals recovered on the next current assignment. The guard deliberately
requires a newer chooser capture, so these writes remained outside it.

| Profile | Trial | Earlier revision → newer revision |
| --- | ---: | ---: |
| reuse-observe-chromium-320 | 2 | 13 → 14 |
| reuse-guard-chromium-320 | 19 | 72 → 73 |
| reuse-guard-chromium-1280 | 19 | 72 → 73 |
| veto-guard-chromium-320 | 11 | 44 → 45 |

Both request guards stayed on. The audit verified 608 applied original
requests and 474 applied chooser requests, with 22 stale chooser requests
skipped. Separately, 27 conflicting plain reads found the original already
behind the owner and remained eligible for normal assignment.

### Remaining failures

All final live selections and owner values agreed with intent. Selection
markers remained stale in 133 trials, including 105 on the original, 35
on the chooser and seven on both. In 97 of 120 trials that changed both
lists, the dense markers were stale. All 120 double repeats agreed.
The chooser's final plan matched intent in every trial, including its 35
DOM mismatches. The trace records chooser plans only. The dense marker
cause remains open.

All 20 strict runs exited 1 with 24 failing sequences each and no browser
errors. All 480 retained the pre-reconciliation closed-selection failure.
Initial opening checks also recorded 50 visibility, 28 selection and 27
first-key selection failures. These counts overlap. The duplicate event,
temporary reversals and marker failures remain in the raw evidence.
The report rejected nine altered traces covering intent, key delivery,
publication, guard decision, veto, scroll, revision, rollback and markers.
Earlier report outputs reproduced byte-for-byte and 5,253 retained files
matched their original hashes.

## Reproduction

Run from the repository root with the same built assets as the prior
comparison. Use a new output directory. Keep strict exits, logs, failure
records and traces together. The report checks evidence integrity and
counts failed observations.

```bash
out=$(mktemp -d dist/reports/priority-second-return-XXXXXX)
for engine in chromium firefox; do
  for width in 320 1280; do
    for kind in reuse veto fresh; do
      if [ "$kind" = fresh ] && [ "$width" = 1280 ]; then continue; fi
      close=apply
      set --
      if [ "$kind" = veto ]; then close=veto; fi
      if [ "$kind" = fresh ]; then set -- --fresh-reopen; fi
      for mode in observe guard; do
        path="$out/$kind-$mode-$engine-$width"
        status=0
        node tools/cem-components/priority-chooser-probe.mjs "$path" "$engine" \
          "$width" keyboard ed02da92 --ps01=open-chooser-page --dense-return=single \
          --trace-writes --candidate=dense-replay --original-replay=guard \
          --late-chooser=guard --reopen-scroll=reveal --close-reconcile="$close" \
          --dense-scalar="$mode" --correct-markers --trace-markers --second-return \
          --immediate-reopen --reconcile-entry "$@" > "$path.log" 2>&1 || status=$?
        echo "$status" > "$path.status"
      done
    done
  done
done
node tools/cem-components/priority-second-return-report.mjs \
  "$out"/*/second-return.json > "$out/comparison.json"
```

Local evidence is under `dist/reports/priority-second-return-01/`.
Timing-dependent counts can vary across runs.

## Next step

Replay the recorded dense-to-dense reversals in isolation. Test whether
a fixture-only check for a newer dense capture can prevent each reversal
while still consuming the next current write, including a return to an
older scalar value. Keep chooser conflicts and marker mismatches separate.
Stop before any shared behavior or [scheduling change](../../../docs/cem-paired-selection-contract.md#scheduling-constraint).
