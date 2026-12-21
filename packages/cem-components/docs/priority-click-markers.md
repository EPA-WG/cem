# Trusted Priority option clicks in the disposable fixture

The [click experiment](../../../tools/cem-components/priority-marker-trace.mjs)
extends the local keyboard hook only under `--click-markers`. It accepts
a trusted primary click on an enabled retained option while that list
has focus and the correct modal state. It checks the scalar, index and
single selected value after the local setter. While the click is still
dispatching, a change updates the previous and next rows’ `aria-selected`
and `data-active` plus the list’s `aria-activedescendant`. A repeat
records an empty mutation list. No production code changed.

## Coverage

The [pointer comparison](priority-launch-pointer.md) supplies the
baseline. Each of the eight Chromium and Firefox profiles includes six
rapid and six observed launches, plus four extra uninterrupted sequences
on fresh pages. Those sequences click High twice on the original, open
the chooser, click Low twice, then choose Normal. The last choice
supersedes both earlier values. All points are prepared before the burst.
Both request guards, scalar checks, list-only reveal, native defaults
and batching remain in place. Touch is emulated.

The [audit](../../../tools/cem-components/priority-click-report.mjs)
checks trusted targets and event order against the actual marker mutations
and selected DOM rows. Owner revisions, live values and final list markers
are checked independently. These samples cannot establish paint timing
or screen reader output.

## Results

**All 288 changes aligned before input and change. All 64 repeats
remained silent. The strict audit exited 1 for eight hidden originals.**
Chromium 148.0.7778.96 and Firefox 150.0.2 ran at 320 and 1280 CSS px
with mouse and emulated touch. All eight delivery runners exited 0.

| Route | Launches aligned | Original changes | Chooser changes | Silent repeats | Both lists aligned at settlement |
| --- | ---: | ---: | ---: | ---: | ---: |
| Rapid | 48/48 | 48 | 48 | 0 | 48/48 |
| Observed | 48/48 | 48 | 48 | 0 | 48/48 |
| Repeat then Normal | 32/32 | 32 | 64 | 64 | 24/32 |

Each change wrote exactly five markers. Each repeat wrote none and
produced no input, change or owner capture. The original held High and
marked High at launcher pointer-down and click in every sequence.
Preserve the previous 48 rapid failures as a separate baseline.

In all 32 extended sequences the owner captured High, Low and Normal at
revisions 1, 2 and 3. The guard rejected 15 stale chooser reads. Both
live values and the active chooser markers finished on Normal. In eight
Chromium sequences the hidden original still marked High in its selected
row, active marker and active descendant. Three occurred with the mouse
at 320px, four with the mouse at 1280px and one with touch at 320px.

Each mismatch had one original publication during edit recording.
It applied without marker operations or DOM writes. The other 24
extended sequences had two publications with seven marker writes each.
The comparison ends with the modal open. It cannot establish whether
the stale markers survive dismissal or become visible at focus return.

The audit rejected 14 altered traces. The previous keyboard and pointer
reports reproduced and 6,757 retained files matched their hashes.

## Next check

Trace the original at native dismissal, launcher focus and immediate
reverse navigation after the newer Normal edit. Compare Escape and Done.
Keep the eight raw failures and the existing close reconciliation.
Stop before changing marker or scheduling policy. PS-02 remains blocked.

## Reproduction

Follow the [pointer command](priority-launch-pointer.md#reproduction)
using revision `dd1f842a` with `--click-markers` added in a separate
directory. Preserve the eight `pointer-launch.json` files. The additional
[controlled checks](../../../tools/cem-components/priority-click-check.mjs)
use real browser events and an isolated setter to test the marker hook.

```bash
node tools/cem-components/priority-click-check.mjs
node tools/cem-components/priority-click-report.mjs dist/reports/priority-click-01/*/pointer-launch.json
```

Both engines rejected eight cases without marker mutations and accepted
one trusted change. The refusals cover opt-out, synthetic click, disabled
row, focus loss, silent setter, wrong row, newer value and a setter after
dispatch. The first disabled-row test timed out waiting for Playwright’s
locator to become enabled. The check now clicks the row coordinates
and verifies trusted delivery before checking for zero mutations.
