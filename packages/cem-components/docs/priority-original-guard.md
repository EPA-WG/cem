# Fixture guard for a newer original Priority capture

The [queued replay](priority-high-queue.md) previously lost 16 High
changes and published 16 extra Low repeats. The opt-in
[chooser check](../../../tools/cem-components/priority-late-chooser.mjs)
extends only the disposable paired fixture. Both existing request guards,
scalar checks, native focus, dismissal, batching and readiness remain in
place. There are no application changes.

## Eligibility

The guard evaluates the request at consumption. The original capture
must match the current owner revision, source and value. Both retained
lists must already hold that value. An older conflicting value and
stamp must trace to the same dialog snapshot and owner projection,
and still match the chooser attributes. The guard skips the conflicting
assignment while leaving the stamp consumed. Repeated stamps with a
changed scalar go through the same checks.

Each engine prevented all 32 saved reversals, including 29 fresh
requests and three repeated stamps. The second read of each saved case
also preserved Low. The 27 controlled cases per engine cover current
requests, invalid tokens, missing or unrelated scalar writes, divergent
live values, changed owner metadata, pending and typed input, detachment,
reset and newer local and original edits. The existing 11 original,
18 chooser and 19 dense scalar checks passed per engine.

## Live comparison

**All 64 delivered clicks behaved correctly.** Each group covered
Chromium and Firefox, 320 and 1280 CSS px, mouse and emulated touch,
Escape and Done. Both groups used the visibility control. The previous
uninterrupted misses remain open.

| Group | High changes published once | Low repeats silent | Both lists aligned at settlement |
| --- | ---: | ---: | ---: |
| Natural | 16/16 | 16/16 | 31/32 |
| Controlled queue | 16/16 | 16/16 | 30/32 |

All 31 recorded reads that arrived before pointerdown were refused
(27 fresh, four repeated). The last recorded read arrived after a new
High click in Chromium at 1280px with a mouse. The owner and both live
values already held High. Keep this missed timing window separate from
the 31 refusals. The strict audit also flags 15 other accepted old
stamps after High clicks. All matched revision 5 High.

The strict audit exits 1. Three hidden originals retained Low markers
with live High at settlement. These occurred in Firefox 320px touch
(natural), Firefox 320px mouse and Chromium 1280px touch (queued).
All three produced High snapshots and entered original publication.
That observation alone does not verify which marker writes applied.

Two initial Firefox profiles timed out waiting for visibility before
their first queued click. Their final samples showed an open dialog.
Keep both incomplete runs, including a further natural hidden marker
failure in the 320px mouse run. The table uses separate complete reruns
of Firefox 320px mouse and 1280px touch with the same timeout. All eight
complete delivery runners exited 0.

## Next check

Trace hidden original Low markers after the chooser publishes High at
revision 5. Inspect the retained worker plan and actual DOM writes at
publication, then test whether the mismatch survives native dismissal
and immediate reverse navigation. Keep the matching High reads separate
from conflicting assignments. Stop before changing marker correction,
shared eligibility or scheduling. PS-02 remains blocked.

## Reproduction

Follow the [queue command](priority-high-queue.md#reproduction) at baseline
`6c6b6196` and add `--guard-original-capture` in a fresh directory.
Use exactly one complete report per browser, width and pointer profile.
Keep incomplete reports separately. For the saved comparison, use the
original guard-off reports as input.

```bash
node tools/cem-components/priority-original-replay-check.mjs --guard-original-capture \
  dist/reports/priority-high-queue-01/run*/pointer-launch.json
d=dist/reports/priority-original-guard-01
node tools/cem-components/priority-low-reopen-report.mjs \
  --guard-original-capture --queue-high --replay-high=recorded \
  "$d"/run*chromium*/pointer-launch.json "$d"/run*coarse-on-firefox-320/pointer-launch.json \
  "$d"/run*fine-on-firefox-1280/pointer-launch.json "$d"/isolated/run*/pointer-launch.json
```
