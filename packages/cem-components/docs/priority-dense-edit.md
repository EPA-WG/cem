# Replaying older Priority writes after a newer dense edit

The [second return comparison](priority-second-return.md#four-reversals-after-a-dense-change)
captured four Chromium rollbacks. The original list received an earlier
scalar, the user changed the same list again, and the model applied the
earlier scalar after that edit. Each list eventually recovered.

## Result

The [isolated runner](../../../tools/cem-components/priority-original-replay-check.mjs)
replayed the same 593 plain scalar decisions from the 480 trials in each
engine. Each column uses the same recorded input. These are model checks,
including Chromium recordings replayed in Firefox. They give no new
estimate of how often the timing occurs during keyboard interaction.

| Outcome per engine | Existing guards | Also guard newer dense edits |
| --- | ---: | ---: |
| Dense-to-dense reversals reproduced | 4 | 0 |
| Older writes blocked after a chooser change | 3 | 3 |
| Ordinary decisions allowed outside those seven conflicts | 586 | 586 |
| Recorded follow-up writes left the model current | 4/4 | 4/4 |
| Controlled returns to the older endpoint applied | 4/4 | 4/4 |

Both Chromium and Firefox passed. The [optional fixture check](../../../tools/cem-components/priority-late-chooser.mjs)
retains the owner snapshot, render token, actual attribute write and
ordinary-model requirements. It also accepts a newer capture from the
original list when its source matches the owner event target, the revision
and value agree with the owner, and the live value already matches that
newer edit. Only an older, conflicting scalar is skipped. Both request
guards and protection for newer chooser edits stay enabled in both runs.

The [replay](../../../tools/cem-components/priority-dense-scalar-check.mjs)
keeps the same model through the recorded recovery. With protection off,
the next write corrects the rollback. With protection on, the stored
authored value already matches the next write, so the model needs no
assignment. A separate synthetic edit then returns to the older endpoint
at a new revision. The check requires both assignment hooks to run and
the authored and live values to match.

Each mode also passed 19 controls for newer dense captures per engine,
including repeated reads, writes before and after the edit, mismatched
metadata, detached controls, typed and pending values and value requests.
Earlier request and scalar controls and the 416 scalar and 153 chooser
read replays retained their results.

## Scope and evidence

Only the isolated runner enables the extra check. The keyboard fixture and
shipped code retain their previous behavior. Native activation, selection
and focus, cancellation, list-only reveal, queued updates, batching,
supplemental tooltips and density rules are unchanged.

The prior reports reproduced byte-for-byte. The 5,377 retained files
matched their hashes. Keep the original duplicate publication, four
temporary reversals, 133 settled marker mismatches and all strict failures
open. The isolated replay does not exercise DOM marker publication.

## Reproduction

Use the retained profiles and built choice capability from the previous
experiment. The second-return report first audits the source traces.

```bash
dir=dist/reports/priority-second-return-01
node tools/cem-components/priority-second-return-report.mjs \
  "$dir"/*/second-return.json | cmp - "$dir/comparison.json"
for mode in off on; do
  set --
  if [ "$mode" = on ]; then set -- --guard-dense-edits; fi
  node tools/cem-components/priority-original-replay-check.mjs "$@" \
    "$dir"/*/second-return.json \
    dist/reports/priority-close-reconcile-01/*/immediate-reopen.json \
    dist/reports/priority-original-replay-01/{reuse,fresh}-*/immediate-reopen.json
done
```

Local logs and retained hashes are under `dist/reports/priority-dense-edit-01/`.

## Next step

Compare the extra guard off and on in the disposable second-return
keyboard fixture. Retain the original timing, veto and fresh-document
controls. Count observed conflicts separately from opportunities that
never occur. Track the live value, publication count and marker agreement
independently. Stop before shared behavior or [scheduling changes](../../../docs/cem-paired-selection-contract.md#scheduling-constraint).
