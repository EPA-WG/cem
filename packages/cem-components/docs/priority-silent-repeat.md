# Late Priority patches after a silent repeat

**Fixture only. PS-01 remains open and PS-02 stays blocked.** The
[active-marker experiment](priority-active-markers.md) recorded four
Chromium rollbacks. Home or End repeated the current dense selection
after an admitted close. The pre-key guard expired, then an older
worker patch restored the previous option until the next publication.

## Guard boundary

The [disposable page hook](../../../tools/cem-components/priority-dense-marker-correction.mjs)
suspends protection at dense keydown. Only a trusted Home or End on the
focused original can qualify. The endpoint, live selection, owner value
and revision must agree. The local setter must run for that value and the
active-marker hook must record zero changes. A repeat is a user action,
so the setter itself must be the ordinary local path. The silence refers
to the absence of input, change and a new owner capture.

Only the exact pending snapshot from one revision earlier can qualify.
The hook requires a closed dialog, continued list focus, the original
owner and retained nodes, the same token and the verified seven-attribute
patch. It reverses five mutations after publication. A different key,
focus loss, input, change, a subsequent capture even at the same value,
a newer snapshot or trial reset invalidates the evidence. The audit
replays the worker patch and the separate repair in order, including
whether publication preceded keyup.

Neither the key nor the event is delayed or replayed on the live route.
The two request guards, both scalar checks, active markers, existing
corrections, cancellation and list-only reveal remain enabled. Native
selection, focus, rendering and batching follow the existing paths.
Shipped code, densities and supplemental tooltips are unchanged.

## Recorded rollback controls

The [controlled check](../../../tools/cem-components/priority-silent-repeat-check.mjs)
uses real DOM nodes and recorded keyboard, setter and worker metadata.
It reconstructs the old and new cutoff on the same four inputs in each
browser. It does not recreate browser scheduling.

| Browser | Old cutoff reproduced | Extension protected | Current patch accepted | Refusals without writes |
| --- | ---: | ---: | ---: | ---: |
| Chromium | 4/4 | 4/4 | 4/4 | 100/100 |
| Firefox | 4/4 | 4/4 | 4/4 | 100/100 |

Each case ran 25 negative checks. These include a newer dense edit, a
newer revision with the same value, a second key, lost and restored
focus, a replacement row and a replaced owner binding. A second call on
the repaired DOM wrote nothing. The unchanged current worker patch then
applied without another correction in both arms.

## Live keyboard results

**The final dense keyup was current in all 120 repeats and 120 changes.**
Both lists agreed at settlement in 240/240 trials. Chromium 148 and
Firefox 150 each ran 24 sequences per profile. Reused pages covered
320 and 1280 CSS px with ordinary and vetoed closes. Fresh pages covered
320 CSS px. The main comparison used Home and End, with immediate
reverse navigation after Escape.

The hook protected 11 patches before the dense key and seven after a
verified repeat. All seven post-repeat patches occurred in Chromium.
One arrived before keyup and six afterward. None escaped protection.
Firefox had no live post-repeat conflict in this run. Its four controlled
replays above use Chromium records. These timing samples do not estimate
incidence.

| Chromium profile | Protected before keyup | Protected after keyup |
| --- | --- | --- |
| Fresh 320 | None | Trials 5, 13, 21 |
| Reused 320 | None | Trial 13 |
| Veto 320 | None | Trials 20, 21 |
| Veto 1280 | Trial 21 | None |

Across the full route the active list made 3,600 local marker writes for
720 changes and zero for 432 repeats. Tab, launcher Enter, Escape and
post-veto keys retained current markers. All 480 native returns and 192
vetoes preserved their routes. The chooser request guard skipped 14
requests. The scalar guards skipped three stale reads after chooser edits
and two after dense edits.

### Retained failures

All ten strict runs exited 1 with 24 failed sequences each and no browser
errors. The closed chooser lagged before entry reconciliation in every
trial. At the first page sample it still had stale markers in 101 trials,
including 20 with stale live values. The focused original was current.
At the initial chooser key High extended 2 CSS px below the visible
area in 22 trials. The earlier rollbacks and all original failures remain
in the baseline evidence.

## Reproduction

Run the controlled check on the ten preceding main profiles. Keep the
separate consecutive-key arms out of that input.

```bash
node tools/cem-components/priority-silent-repeat-check.mjs \
  dist/reports/priority-active-01/{fresh,reuse,veto}-*/second-return.json
```

For live keyboard input use the [active-marker main comparison](priority-active-markers.md#reproduction)
with revision `6870c6b1`, a new directory and the additional flag
`--protect-silent-repeat`. Keep all strict exits and run both reports
including `--keyup`. In the original-list counts, `protectedBeforeKeyup`
and `protectedAfterKeyup` identify repaired trials. The corresponding
`rollback` fields retain unprotected occurrences.

Local evidence is under `dist/reports/priority-silent-01/`. The audit
rejected 19 altered traces or configurations. Earlier comparisons
reproduced and 5,867 retained files matched their hashes.

## Next check

Trace the 2 CSS px clipping of High in the unpaired fixture at initial
focus and after local selection changes. Compare the row and list client
bounds, scroll offsets and timing of the existing reveal. Separate the
[earlier paired entry test](priority-entry-scroll.md) and the
[immediate reopening check](priority-reopen-scroll.md). Stop before
changing scrolling, sizing or shared scheduling. The independent
[rapid launch failure](priority-ps01-review.md) remains open.
