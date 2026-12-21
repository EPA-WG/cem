# Original Priority selection before the dialog opens

**In all 24 rapid Low-to-High changes, the original list still marked
and outlined Low at Tab and Enter.** Its live value and the owner
already held High. At Tab the list still had keyboard focus. At Enter
focus was on the launcher and the dialog was closed. Both rows fit
within the visible list at those samples.

## Timing

Chromium 148.0.7778.96 and Firefox 150.0.2 each ran four 24-sequence
profiles at 320px. The table counts sequences where the selected row,
active marker, active descendant and computed solid outline all pointed
to the previous value. Columns overlap.

| Initial original-list action | Sequences | Keyup | Tab | Enter | Before admission | First chooser key |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Change with setup wait | 72 | 72 | 0 | 0 | 0 | 0 |
| Change without setup wait | 24 | 24 | 24 | 24 | 24 | 11 |
| Repeat current selection | 96 | 0 | 0 | 0 | 0 | 0 |

The [local marker hook](../../../tools/cem-components/priority-marker-trace.mjs)
requires edit recording to be active. The initial dense key occurs
during setup, before recording starts. All 96 changes had the new live
value and previous markers at input, change and keyup. All 72 paced
changes published the matching original worker plan before Tab. None
of the 24 rapid changes did so before admission. Thirteen published
before the first chooser key. The remaining 11 still had stale markers
behind the modal, five in Chromium and six in Firefox. These are a
subset of the 24 exposed failures. The [previous nine background
mismatches](priority-initial-admission.md) came from a different run.

The extra trace reads retained nodes and computed styles synchronously.
It cannot establish which frames were displayed or what assistive
technology announced. The measurements can affect timing. No waits,
focus changes, marker writes or scheduling changes were added.

## Other checks

Initial reconciliation aligned the chooser at admission, first focus
and first edit in all 192 sequences. Every targeted Home published Low
once. The guard rejected 12 late High reads. The existing list-only
reveal, both request guards, both scalar checks, native handling and
batching remained enabled. All 384 launcher returns aligned. The 11
originals with background lag agreed before focus returned.

All eight strict runners retained exit 1. Preserve the 11 open-selection
failures, 192 closed-selection failures at dense keyup and 89 hidden
page-return mismatches. Both lists reached the intended final selection
in all 192 sequences. The earlier strict verdicts remain unchanged.

## Reproduction

Use the [initial admission comparison](priority-initial-admission.md#reproduction)
with revision `d0fa9ac1` and add `--trace-initial-dense` to all eight
profiles in a separate directory. Keep the existing geometry, exposure,
initial Home and second-return audits. Run the additional
[dense selection audit](../../../tools/cem-components/priority-initial-dense-report.mjs)
on the same files.

```bash
node tools/cem-components/priority-initial-dense-report.mjs dist/reports/priority-initial-dense-01/*/second-return.json
```

The audit rejected eight altered Tab and Enter records. Earlier reports
reproduced and 6,487 retained evidence files matched their hashes.

## Decision

Test the existing local marker update on the initial trusted dense edit
in the disposable fixture, before input and change. Keep the other edit
guards on their current recording boundary. Check that repeats remain
silent, the correct row is marked at Tab and Enter, and later worker
publications preserve newer edits. This would change setup behavior,
so the trace stops here. PS-02 remains blocked.
