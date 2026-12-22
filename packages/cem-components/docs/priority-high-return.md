# Original Priority markers after the revision 5 High edit

The original list can retain Low while the worker considers High
selected. Revision 5 then publishes successfully without changing any
marker. The existing close reconciliation has a separate chance to
restore High before the original becomes interactive.

## Evidence

The [guard comparison](priority-original-guard.md) preserved three
hidden failures in complete profiles and another in an interrupted
profile. All four have the same sequence in the saved DOM records.

1. An original High publication left a High worker plan committed.
   The first close restored Normal in two cases. In the other two,
   late patch protection restored Normal after the first close.
2. The original Low click changed the DOM markers to Low. The original
   took Low snapshots at revision 4. None of their tokens published.
3. The chooser published High at revision 5. The original then used
   the earlier High plan as its diff baseline. Its marker operation
   list and actual DOM writes were both empty. The DOM retained Low.

The old reports contain plan IDs and DOM changes. The new
[trace](../../../tools/cem-components/priority-marker-trace.mjs)
also records the previous and resulting worker marker values at each
original publication. The [audit](../../../tools/cem-components/priority-high-return.mjs)
matches the exact revision 5 snapshot and publication tokens, checks
the four retained nodes and replays their mutation records.

## Dismissal and reverse navigation

The comparison uses Chromium and Firefox, mouse and emulated touch,
320 and 1280 CSS px, natural and controlled delivery, and both Escape
and Done at each dismissal. Every second edit targets High. The
fixture waits for settlement to sample the hidden original, then
dismisses and immediately presses Shift+Tab without an intervening
check. It leaves the existing close reconciliation, request guards,
native focus handling and render batching intact.

**All 64 High edits published once. All 64 returns exposed High.**
The strict audit still exits 1. Three originals retained Low while
hidden, and 34 old High reads after the click matched revision 5 High.
Keep those matching reads separate from the 32 conflicting reads
refused before pointerdown in the controlled queue.

| Group | Low plan to High | Normal plan to High | High plan to High with hidden Low | Visible High on return |
| --- | ---: | ---: | ---: | ---: |
| Natural | 26 | 5 | 1 | 32/32 |
| Controlled queue | 20 | 10 | 2 | 32/32 |

The 61 changed plans produced seven marker writes each. All three
unchanged plans followed late patch protection and the local Low click.
Both Low snapshots in each case failed to reach publication. The
existing close reconciliation changed five attributes before launcher
focus returned. Two mismatches preceded Escape and one preceded Done.
Shift+Tab reached the original with live High, High selected and active,
the correct active descendant and a visible High outline. No sampled
exposed state showed Low. These checks cannot establish paint or speech
timing between samples.

All eight complete runners exited 0. The Firefox 320px touch profile
timed out waiting for visibility before its first queued click. Keep its
partial report independently. The table uses a separate complete run
with unchanged timing. Nine altered traces were rejected. The previous
four audits reproduced byte for byte.

## Next check

Test a fixture-only correction at successful revision 5 publication
when the worker retains High and emits no marker changes. Require the
same retained nodes, the recorded local Low writes, current owner and
live High, matching publication token and no intervening marker writes.
Exercise newer edits and invalid evidence as refusal cases. Retain
close reconciliation and the earlier failures. Stop before shared
changes. PS-02 remains blocked.

## Reproduction

Follow the [guarded queue command](priority-original-guard.md#reproduction)
at baseline `1e5a54f4` with `--trace-high-return` added to each profile.
Use a fresh directory. Keep incomplete reports separate.

```bash
d=dist/reports/priority-high-return-01
node tools/cem-components/priority-low-reopen-report.mjs --trace-high-return \
  --guard-original-capture --queue-high --replay-high=recorded \
  "$d"/run*chromium*/pointer-launch.json "$d"/run*firefox-1280/pointer-launch.json \
  "$d"/run*fine-on-firefox-320/pointer-launch.json "$d"/isolated/run*/pointer-launch.json
```
