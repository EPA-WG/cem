# Fixture-only correction at revision 5 High publication

The [return trace](priority-high-return.md) found a retained High plan
with the original DOM still marking Low. The opt-in
[correction](../../../tools/cem-components/priority-high-correction.mjs)
runs after successful publication, while the chooser is still modal.
It leaves the worker plan and raw patch intact. Existing marker
protection runs first. Native close reconciliation remains available.

## Evidence required before writing

* The retained original and chooser share the same owner. Both live
  values, indices and selected values agree on High with the revision 5
  chooser capture. The original consumed the matching owner request.
* The local original click changed Normal to Low at revision 4. Its
  five mutations are intact. The earlier High publication is still
  committed and no Low snapshot published. The check refuses an
  intervening snapshot with ambiguous revision or token evidence.
* The original High snapshot and successful publication share the
  current token. Both worker plans specify High for the same four
  nodes. No structural changes, marker operations, marker writes or
  unexplained outside mutations intervened. The DOM still matches Low.
* All evidence is checked before changing the active descendant and
  the selected and active attributes of Low and High. The fixture saves
  those five mutations separately from the worker's empty diff.

## Replay and live comparison

Each engine [replayed](../../../tools/cem-components/priority-high-correction-check.mjs)
the three saved failures and restored High with exactly five writes
per case. Each refused 90 altered cases without any marker writes,
including newer captures and setters, repeated edits, changed nodes,
wrong tokens, invalid Low snapshots and mismatched plan or DOM state.

The first live implementation observed writes through a wrapper that
missed the earlier guard's direct request receipt. It left three hidden
Low cases unchanged. A separate Chromium diagnostic run recorded the
refusal stages. The final fixture reads the complete existing event
trace at publication. No request guard, native behavior or scheduling
policy changed.

The initial 64 trials and 32 Chromium diagnostic trials also retained
three lost original Low clicks, all on emulated touch. In these traces
a revision 2 Low request was applied after the first close had restored
Normal at revision 3. Low was already live when the user clicked it.
The markers still exposed Normal. No original capture occurred and
the next High edit became revision 4. Keep these failures outside the
revision 5 correction count.

**All 64 completed comparison trials reached revision 5 and settled
with High on both lists.** All 64 immediate Shift+Tab returns exposed
a visible High selection. The guard refused all 32 injected conflicting
reads before pointerdown. The strict audit still exits 1 for 35 old
High reads after the new High click. All matched the revision 5 value.

| Delivery | Ordinary worker updates | Five-write corrections | Hidden Low after publication |
| --- | ---: | ---: | ---: |
| Natural | 31 | 1 | 0 |
| Controlled queue | 31 | 1 | 0 |

The Firefox 320px mouse correction followed late patch protection.
The Chromium 1280px touch correction followed first-close reconciliation.
Neither needed writes at the second close. Eight altered audit records
were rejected. After adding explicit missing-record checks, both browsers
also replayed the two live corrections and refused all 60 altered cases.

Both initial Firefox 320px profiles timed out waiting for visibility.
The comparison uses separate complete reruns with the same timeout.
Keep both incomplete traces, including one additional corrected touch
case, outside the totals. All five earlier audits reproduced unchanged.

## Next check

Investigate the separate lost original Low click. Replay the older
revision 2 Low request between the first close and the original click,
with the revision 3 chooser capture still Normal. Verify the live value,
markers, trusted click and owner capture. Compare delivery before and
after reverse focus. Keep the revision 5 guard separate. Stop before
changing either request guard or scheduling. PS-02 remains blocked.

## Reproduction

Use the [return trace command](priority-high-return.md#reproduction)
with baseline `b9127694` and add `--correct-high-return` to each
profile in a fresh directory. Supply the original uncorrected reports
to the replay and separate corrected reports to the live audit.

```bash
d=dist/reports/priority-high-return-01
node tools/cem-components/priority-high-correction-check.mjs \
  "$d"/run*chromium*/pointer-launch.json "$d"/run*firefox-1280/pointer-launch.json \
  "$d"/run*fine-on-firefox-320/pointer-launch.json "$d"/isolated/run*/pointer-launch.json
d=dist/reports/priority-high-correction-01/complete
node tools/cem-components/priority-low-reopen-report.mjs --correct-high-return \
  --trace-high-return --guard-original-capture --queue-high --replay-high=recorded \
  "$d"/run*chromium*/pointer-launch.json "$d"/run*firefox-1280/pointer-launch.json \
  "$d"/isolated/run*/pointer-launch.json
```
