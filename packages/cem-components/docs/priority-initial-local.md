# Priority initial dense edit in the isolated fixture

**2026-12-21 · The original list agreed at every sampled interaction
boundary in 192 keyboard sequences. PS-01 remains open.** Chromium
148.0.7778.96 and Firefox 150.0.2 each ran four 24-sequence profiles
on reused pages at 320 CSS px. Production code and sizing are unchanged.

The [fixture hook](../../../tools/cem-components/priority-marker-trace.mjs)
records the live value at a trusted Home or End on the original list.
During setup it checks the committed scalar, index, selected values,
focus, modal state and retained rows before updating the markers. It
leaves edit recording and the other guards on their existing boundaries.
No wait, focus move, scroll or extra render was added.

| Initial action | Sequences | Marker writes per action | Input / change pairs | Stale at Tab or Enter |
| --- | ---: | ---: | ---: | ---: |
| Paced change | 72 | 5 | 72 | 0 |
| Change without the setup wait | 24 | 5 | 24 | 0 |
| Repeat | 96 | 0 | 0 | 0 |

All 96 changes updated the previous and next rows’ `aria-selected` and
`data-active` attributes and the list’s `aria-activedescendant` before
input and change. Each produced one owner capture. Repeats left the
revision unchanged. The computed outline agreed with the live selection
at the local update, input, change, keyup, Tab and Enter where applicable.
Keep the [previous 24 exposed failures](priority-initial-dense.md).

All 72 paced changes published before Tab. Of 24 rapid changes, 13
published between admission and the first chooser key. In the remaining
11 the worker plan still lagged the original DOM at that key. The DOM
already matched the live value in all 24. The earlier 11 background
selection failures are separate observations.

## Later edits and strict failures

The initial Home audit recorded nine rejected late High reads and two
cases with no read. Across the subsequent return traces the scalar guard
skipped two same-route writes and late patch protection intervened three
times. No newer dense edit reversed. All 384 launcher returns aligned.
All 96 final changes published once and 96 final repeats stayed silent.
Both lists settled correctly in 192/192 sequences.

All eight strict runners exited 1. The closed chooser lagged at dense
keyup in 192 sequences and at page return in 94. These counts overlap.
Keep all raw failures, including earlier launch misses. The browser
checks still wait for launcher focus and dialog visibility and inspect
Done before sending Shift+Tab. Synchronous style reads can affect timing.
This run cannot prove uninterrupted key delivery, paint or spoken output.

## Reproduction

Follow the [initial dense trace](priority-initial-dense.md#reproduction)
with revision `573caa39` and add `--initial-local-markers` to all eight
profiles in a new directory. Retain the same per-profile return, geometry
and exposure reports and both combined audits.

```bash
node tools/cem-components/priority-initial-dense-report.mjs dist/reports/priority-initial-local-01/*/second-return.json
```

The audit rejected ten altered records covering missing, late, incorrect
and redundant writes, repeat mutations, event capture and publication.
Earlier comparisons reproduced and 6,587 retained files matched their hashes.

## Next check

Test uninterrupted Tab, Enter, Shift+Tab and Home with the same fixture
at 320 and 1280 CSS px. Record the actual trusted targets, native opening,
focus and owner captures without intervening assertions or browser reads.
Keep the observed route above as a separate control. Stop before any
change to scheduling or native readiness. PS-02 remains blocked.
