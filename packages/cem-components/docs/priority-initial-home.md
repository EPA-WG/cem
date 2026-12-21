# Initial Home before Priority request consumption

**Home reached the focused chooser in all 96 Home trials. Twelve edits
were lost.** In each loss the owner already held High at Enter and first
dialog focus. The chooser still held Low at Home, so the local setter
treated Low as a repeat. It wrote no markers and emitted neither input
nor change. The pending High request then reached the model. At Escape
the owner still held High at the same revision.

Eleven of the twelve keys preceded delivery of the dialog's High scalar
and request. One Chromium key followed delivery but preceded model
consumption. The [owner marker hook](priority-owner-markers.md) runs at
consumption. It cannot prevent this earlier failure. This differs from
the [original Firefox miss](priority-setup-trace.md) where High was live
at Home and Low was marked. It also differs from a key missing the
dialog during launch.

## Matched keyboard comparison

Chromium 148.0.7778.96 and Firefox 150.0.2 each ran four 24-sequence
profiles at 320px. In each profile six Home trials followed a dense
Low-to-High edit and six started with High already selected. The other
12 sequences started with Low and retained the usual waits.

| Wait after dense High | Wait after Shift+Tab | Low captured after a new High | Low captured with High already selected |
| --- | --- | ---: | ---: |
| Yes | Yes | 12/12 | 12/12 |
| Yes | No | 12/12 | 12/12 |
| No | Yes | 12/12 | 12/12 |
| No | No | 0/12 | 12/12 |

These are observed timings. Keeping one wait is no guarantee of future
delivery. No response was held. The fixture retained the native dialog
visibility and initial focus checks. In immediate runs Playwright sent
Home directly after Shift+Tab without another locator check, evaluation
or settlement wait. A passive window capture listener started the existing
edit observer at trusted Home keydown before document capture. Both
comparison arms used that same listener. The audit checked the trusted
key sequence, list focus, live value, markers, request revision and
owner capture. The original guards, list-only reveal, local and owner
markers, native defaults and batching remained in place.

## Retained failures

All eight strict runs exited 1. The two runs without either wait also
failed the second-return audit at zero-based trial 1 because it requires
the earlier edit to have succeeded. Keep both failures. At Escape after
the lost edits, High was live in all 12 cases and Low remained marked
in eight. Other checks recorded 183 closed-selection failures and 92
hidden page-return mismatches. Counts overlap. No sampled key showed
clipping. Subsequent edits reached the final expected selection on both
lists in all 192 sequences. They cannot recover a missing Home capture.

## Reproduction

Use the [ordinary owner marker profile](priority-owner-markers.md#reproduction)
at revision `90a21a1a` on reused 320px pages in each browser. Omit
`--home-response`. Run once per browser for each `--initial-home`
value of `wait`, `immediate`, `rapid-wait` and `rapid-immediate`.
The rapid prefix omits the first setup wait on High starts. Keep the
geometry, exposure (including `--keyup`) and strict second-return reports
separate per profile. The [first-edit audit](../../../tools/cem-components/priority-initial-home-report.mjs)
reads the raw sequences independently.

```bash
node tools/cem-components/priority-initial-home-report.mjs dist/reports/priority-initial-home-01/*/second-return.json
```

Four altered Home samples were rejected. Prior comparisons reproduced
and all 6,287 retained evidence files matched their hashes.

## Decision

Test the fixture's existing reopening reconciliation on the first
opening of the unpaired chooser. Recheck the captured owner revision
after native preparation and immediately before `showModal()`. Verify
that High is live and marked before focus, that Home publishes Low once,
and that late High requests cannot undo it. This changes initial
admission behavior and needs a decision. PS-01 remains open and PS-02
stays blocked.
