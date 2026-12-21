# Live Priority keyboard comparison after immediate reopening

The [isolated replay](priority-dense-edit.md) found four older dense writes
that could temporarily reverse a newer edit from the same list. This
comparison tests the opt-in guard with real Playwright keyboard input on
the disposable Priority page. The shipped runtime and demo are unchanged.

## Scope

The [probe](../../../tools/cem-components/priority-chooser-probe.mjs)
accepts `--guard-dense-edits` only with the second return and existing
chooser scalar guard enabled. Both directions of request protection,
close and entry reconciliation, list-only reveal and chooser marker
correction stay enabled in both arms. The fixture preserves ordinary
batching, queued updates, native selection and dismissal, supplemental
tooltips and density rules.

Each run follows the [second-return route](priority-second-return.md#keyboard-route).
After Escape, Shift+Tab and the dense edit, Tab and Enter reopen the dialog
immediately. Native visibility and focus checks precede the chooser key.
The second Escape, Shift+Tab and final dense key have no intervening wait.
Veto profiles cancel the first Escape on each opening and retry after a
repeat. Each mode covers reused documents at 320 and 1280 CSS px, with
and without veto, and fresh documents at 320 CSS px. Each profile contains
24 trials on the Light theme with reduced motion.

Only a chooser repeat followed by a dense change gives two consecutive
dense captures with different values. The [report](../../../tools/cem-components/priority-second-return-report.mjs)
lists zero-based trial numbers by outcome. A trial with no conflicting read
does not demonstrate protection. The [write audit](../../../tools/cem-components/priority-dense-scalar-audit.mjs)
checks the original write against its owner snapshot and the edit revision
at consumption. For a skipped write it verifies silent retention of the
newest value, the owner's current attribute write and the matching original
snapshot and publication without an intervening model assignment.

## Results

Chromium 148.0.7778.96 and Firefox 150.0.2 completed 480 trials across
20 profiles. All 960 admitted closes restored focus to the launcher with
the expected dense selection. All 384 vetoes preserved the modal route.
The chooser list moved on 240 reopenings. Page and ancestor offsets held
throughout all 480.

| Observation | Extra guard off | Extra guard on |
| --- | ---: | ---: |
| Dense changes published once | 120/120 | 120/120 |
| Dense repeats stayed silent | 120/120 | 120/120 |
| Aligned at final dense key | 234/240 | 238/240 |
| Eligible sequences with no conflicting read | 58/60 | 59/60 |
| Actual dense-to-dense conflicts | 2 | 1 |
| Temporary reversals | 2 | 0 |
| Full agreement at page sample | 128/240 | 131/240 |
| Full agreement after ordered settlement | 161/240 | 162/240 |

### Three live conflicts

All occurred in Chromium at 320 CSS px. Firefox encountered none. The
independent timing samples establish what happened at these reads. They
are too sparse to estimate a change in failure rate.

| Profile and trial | Older → current revision | Observed outcome |
| --- | --- | --- |
| fresh-off-chromium-320, 2 | 3 → 4 | Low overwrote High until the current write restored High |
| veto-off-chromium-320, 2 | 13 → 14 | Low overwrote High until the current write restored High |
| reuse-on-chromium-320, 19 | 72 → 73 | High was skipped, Low stayed live through the current publication |

The existing scalar guard separately blocked six reversals following
chooser edits. The request guards admitted 613 original and 441 chooser
requests and skipped 26 stale chooser requests.

The [isolated replay](../../../tools/cem-components/priority-original-replay-check.mjs)
then supplied the same 599 recorded scalar reads to each browser. Both
engines reproduced all three dense reversals with the extra guard off
and prevented all three with it on. Both accepted the current write and
a controlled return to the older endpoint. The six chooser protections
held in both modes.

### Remaining failures

All owner and live values settled correctly. Eight final dense keydowns
had stale markers. At settlement, 157 trials still had mismatches,
including 109 on the original, 54 on the chooser and six on both.
All three live conflict trials retained marker failures. When both lists
changed, 101 of 120 trials ended with stale dense markers. When the chooser
repeated before a dense change, eight of 120 did. All 240 final repeats
settled in agreement.

Every strict profile exited 1 with 24 failed sequences and no browser
errors. The pre-reconciliation closed-selection failure remained in all
480 trials. Opening checks also recorded 45 initial visibility, 42 opening
selection and 41 first-key selection failures. Counts overlap. Keep the
earlier duplicate publication, reversals and 133 marker failures open
separately. All 5,387 previously retained files matched their hashes.
The audit rejected 12 altered traces, including missing publication,
incorrect guard decisions and changes to veto or scroll evidence.

## Reproduction

Use the same built capability as the isolated replay. Keep each strict
exit and its raw trace. The audit checks the recorded behavior independently
of the strict verdict.

```bash
out=$(mktemp -d dist/reports/priority-dense-live-XXXXXX)
for engine in chromium firefox; do
  for width in 320 1280; do
    for kind in reuse veto fresh; do
      if [ "$kind" = fresh ] && [ "$width" = 1280 ]; then continue; fi
      close=apply
      if [ "$kind" = veto ]; then close=veto; fi
      for mode in off on; do
        set --
        if [ "$kind" = fresh ]; then set -- --fresh-reopen; fi
        if [ "$mode" = on ]; then set -- "$@" --guard-dense-edits; fi
        path="$out/$kind-$mode-$engine-$width"
        status=0
        node tools/cem-components/priority-chooser-probe.mjs "$path" "$engine" \
          "$width" keyboard d6ced188 --ps01=open-chooser-page --dense-return=single \
          --trace-writes --candidate=dense-replay --original-replay=guard \
          --late-chooser=guard --reopen-scroll=reveal --close-reconcile="$close" \
          --dense-scalar=guard --correct-markers --trace-markers --second-return \
          --immediate-reopen --reconcile-entry "$@" > "$path.log" 2>&1 || status=$?
        echo "$status" > "$path.status"
      done
    done
  done
done
node tools/cem-components/priority-second-return-report.mjs \
  "$out"/*/second-return.json > "$out/comparison.json"
```

The isolated comparison below requires at least one observed dense conflict
for the guarded replay. Live timing can vary.

```bash
node tools/cem-components/priority-original-replay-check.mjs "$out"/*/second-return.json
node tools/cem-components/priority-original-replay-check.mjs \
  --guard-dense-edits "$out"/*/second-return.json
```

Local evidence is under `dist/reports/priority-dense-live-01/`.

## Next step

Trace the original list's retained selection plan, attribute patches and
actual mutations across close reconciliation and the final dense edit.
Compare a change in both lists with a chooser repeat followed by a dense
change. Keep chooser marker evidence and live rollbacks separate. Stop
before shared behavior or [scheduling changes](../../../docs/cem-paired-selection-contract.md#scheduling-constraint).
