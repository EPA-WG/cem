# Priority dismissal after repeated pointer choices

The [trusted click comparison](priority-click-markers.md) ended with
the modal open. This follow-up uses fresh launches in Chromium and
Firefox at 320 and 1280 CSS px with mouse and emulated touch. Every
trial selects High twice on the original, opens the chooser, selects
Low twice and then chooses Normal. The owner captures High, Low and
Normal at revisions 1, 2 and 3. Neither repeat should emit events.

Each profile runs two trials per combination of Escape or Done and
immediate or settled dismissal. Done uses a point calibrated before
the burst. The settled arm drains owner, dialog and list work before
dismissal. Both arms send Shift+Tab immediately after dismissal with
no intervening assertion, evaluation or wait. Native focus restoration,
the existing close reconciliation, request and scalar guards, list-only
reveal and batching remain unchanged.

## Results

**All 64 returns agreed on Normal before native launcher focus.**
The [return audit](../../../tools/cem-components/priority-click-return.mjs)
checks the original during native close, immediately after reconciliation,
at focus and focusin on the launcher, at Shift and reverse Tab, at focus
and focusin on the original, and after settlement.

| Dismissal | Trials | Hidden live value behind at close | Hidden markers behind at close | Aligned returns |
| --- | ---: | ---: | ---: | ---: |
| Immediate Escape | 16 | 16 | 16 | 16 |
| Immediate Done | 16 | 16 | 16 | 16 |
| Settled Escape | 16 | 0 | 6 | 16 |
| Settled Done | 16 | 0 | 7 | 16 |

In 32 immediate trials the original still had an older live selection
when dismissal began. In 13 of the 32 settled trials the live value was
Normal but High remained marked. All 13 were in Chromium, eight with a
mouse and five with emulated touch. The other 19 settled originals
already agreed. The earlier eight failures are separate observations.

The existing close hook corrected all 45 stale marker sets before
native focus returned. The selected row, active marker, active descendant
and computed outline agreed and Normal was visible at each sampled
focus and reverse-key boundary. No repeat emitted events. The guard
rejected 12 stale chooser reads. All eight delivery runners exited 0.
The strict audit exits 1 to preserve the 13 hidden settlement failures.
The trace cannot establish frame-by-frame paint or spoken output.

Nine altered traces were rejected. Injected rollback and clipping were
counted independently. Prior reports reproduced, including the eight
earlier strict failures, and 6,793 retained files matched their hashes.

## Next check

Test an immediate original-list click after reverse navigation. Compare
a repeat of Normal with a change to an endpoint. Check for redundant
events, late overwrites and stale markers before the next interaction.
Keep the existing guards and close handling. PS-02 remains blocked.

## Reproduction

Use the [click experiment command](priority-click-markers.md#reproduction)
at revision `ea22c441` with `--click-return` added to all eight profiles
in a separate directory. Preserve each raw report and the strict exit.

```bash
node tools/cem-components/priority-click-report.mjs dist/reports/priority-click-return-01/*/pointer-launch.json
```
