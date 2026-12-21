# Priority markers when the chooser consumes an owner request

**All 12 delayed Home keys found High live and marked.** The
[previous controlled run](priority-home-response.md) found Low marked
at all 12. Every Home edit still changed the selection to Low. PS-01
remains open because a user can reach the chooser before it receives
the owner value.

## Fixture boundary

The [opt-in hook](../../../tools/cem-components/priority-owner-markers.mjs)
runs immediately after the chooser model assignment during initial setup.
It requires an open modal with focus inside, the original controls and
retained rows, and a scalar single selection. It follows a dense capture
through the owner snapshot, applied owner publication, dialog data
revision, dialog snapshot and applied value and request writes. It
checks the current owner revision again, including for a newer edit
with the same value. The request, normalized selection and live chooser
must agree.

Only the selected flags, active flags and active descendant are updated.
The existing nearest-edge reveal runs on the list after a change. The
hook has no authority over the model assignment itself. A refusal
leaves the markers and scroll position untouched. Both existing request
guards, both scalar checks, active local markers, late patch protection,
native readiness, batching and return behavior remain in place.
No production code changed.

## Browser evidence

Chromium 148.0.7778.96 and Firefox 150.0.2 used ordinary close at
320px. Four matched profiles ran 24 sequences each. Six per profile
changed the original from Low to High and targeted the first Home key.

| Targeted trials | Unheld | Held through Home keyup |
| --- | ---: | ---: |
| Verified requests updated five attributes before worker publication | 12 | 12 |
| Live value, selection and active descendant agreed at Home | 12 | 12 |
| Home wrote five markers and emitted one input and one change | 12 | 12 |
| Older High publication after Home | 0 | 0 |

In a separate 24-sequence Firefox run with the usual setup waits,
ten requests reached the chooser while inactive and two updated the
open list. The dialog had yet to deliver the new value at two initial
focus samples and one Shift+Tab sample. All 24 first endpoint keys
agreed. The earlier [natural Firefox miss](priority-setup-trace.md)
remains open. A controlled delay cannot establish its cause.

All five strict runners exited 1. Keep 120 closed-selection failures
at dense keyup and 45 hidden mismatches at page return, 33 in the
matched profiles and 12 in the ordinary run. All 240 launcher returns
aligned and both lists settled correctly in 120 sequences. No sampled
key showed clipping.

The 26 live marker updates needed no scrolling. In isolated tests using
captured histories, each browser moved a clipped High row by 2 CSS px
without moving the dialog or page or changing focus. Each also refused
17 invalid or repeated attempts without writing markers or scrolling.
These included an older revision with the same value, a replay after
a newer Home edit, failed publications and mismatched scalar writes.

## Reproduction

Use revision `0d5c295c` and add `--owner-markers` to the
[controlled runs](priority-home-response.md#reproduction) and one
[ordinary reused Firefox setup run](priority-setup-trace.md#reproduction).
Keep all five strict exits. Run geometry, second-return and exposure
reports on each profile separately, including `--keyup` for exposure.
Local evidence and the additional checks use the following paths.

```bash
d=dist/reports/priority-owner-markers-01
node tools/cem-components/priority-home-report.mjs "$d"/paired-*/second-return.json
node tools/cem-components/priority-owner-markers-check.mjs "$d"/paired-hold-*/second-return.json
node tools/cem-components/priority-setup-report.mjs "$d"/natural-*/second-return.json
```

Earlier comparisons reproduced. All 6,240 retained evidence files
matched their hashes.

## Next check

Send Home immediately after the initial Shift+Tab without the second
setup wait. Compare against the usual wait, separating keys delivered
before the chooser consumes High from keys delivered after consumption.
Check whether Low produces a new capture or is treated as a local repeat.
Keep this separate from launcher delivery and immediate reopening.
Stop before changing synchronization or native behavior.
