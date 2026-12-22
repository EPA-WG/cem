# Late High marker protection after two chooser edits

The [return click baseline](priority-return-edit.md) recorded eleven
late High patches on the original list. Six arrived before the return
click committed and five after a silent repeat. Keep all eleven failures.

The [fixture guard](../../../tools/cem-components/priority-dense-marker-correction.mjs)
tracks the initial original capture of High at revision 1 and the
chooser captures of Low and Normal at revisions 2 and 3. A pending
original snapshot can render High at revision 1 or while the owner
already holds Low at revision 2. The fixture requires the exact pending
token at close and publication, the retained nodes, the matching plan
and all seven marker operations. The live selection and owner must
still agree on Normal at revision 3. The original worker patch runs
unchanged. The guard restores the five changed attributes synchronously
within publication.

A return setter suspends protection. A verified zero-write Normal
repeat can restore eligibility. A newer endpoint edit or snapshot
invalidates it. This opt-in covers the specific three-revision route
in the disposable fixture. Both request guards, scalar checks, native
defaults, batching and production code remain unchanged.

## Controlled replay

The [replay](../../../tools/cem-components/priority-high-check.mjs)
uses the recorded event sequence and reconstructs the worker marker
records from the saved DOM attributes. Each browser restored 11/11
stale patches and refused 115 altered cases without marker mutations.
Cases include a missing or incorrect history, a different render token,
a changed plan, a newer edit or snapshot and a repeat with unexpected
writes. The live comparison separately uses real worker plans.

## Live comparison

**All 96 return clicks aligned through settlement.** Chromium and
Firefox each ran mouse and emulated touch at 320 and 1280 CSS px.
Every profile crossed Escape and Done, immediate and settled dismissal,
and all three return choices.

| Return choice | Trials | Owner captures on return | Restored before commit | Restored after repeat |
| --- | ---: | ---: | ---: | ---: |
| Normal | 32 | 0 | 2 | 6 |
| Low | 32 | 32 | 0 | 0 |
| High | 32 | 32 | 2 | 0 |

Eight late patches came from revision 1 and two from revision 2.
The [audit](../../../tools/cem-components/priority-return-edit.mjs)
retains the raw High writes and checks each synchronous restoration
against the exact inverse mutations. All ten were restored. No original
live-value reversal or stale selection remained at the sampled click
boundaries. Every Normal repeat stayed silent. No correction replaced
a newer endpoint edit. The ten live patches and eleven recorded
replays are separate samples. These checks cannot establish paint timing
or speech output.

All eight delivery runners exited 0. **The strict audit still exits 1.**
Fourteen hidden originals retained High markers after pre-dismissal
settlement. Separately, one Firefox 1280px mouse trial applied an old
High request to the closed chooser following a Low edit on the original.
The chooser subsequently received Low. Keep the prior Firefox 320px
failure open as well. The guard rejected 24 other stale chooser reads.

The audit rejected eleven altered protection records. Prior keyboard,
pointer and guard checks reproduced. All 6,865 retained evidence files
matched their hashes.

## Next check

Trace immediate reopening after the original Low click. Check whether
the old High request can reach native admission, first focus or the
next trusted edit. Compare with a settled reopening and keep the hidden
request distinct from exposed failures. Stop before changing request
handling, native readiness or scheduling. PS-02 remains blocked.

## Reproduction

Follow the [return click command](priority-return-edit.md#reproduction)
at revision `39e715fa` and add `--protect-initial-high` in a fresh
directory. Preserve the raw patches, separate correction records and
strict audit exit. Replay the original failures independently.

```bash
node tools/cem-components/priority-high-check.mjs dist/reports/priority-return-click-01/*/pointer-launch.json
node tools/cem-components/priority-click-report.mjs dist/reports/priority-high-01/*/pointer-launch.json
```
