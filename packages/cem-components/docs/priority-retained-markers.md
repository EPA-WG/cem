# Retained Priority selection markers after fixture entry

**The entry patch leaves the DOM ahead of the chooser's retained plan.**
When the next choice returns to that plan's endpoint, the worker sees
the same selection in both plans. The resulting patch contains no
selection operations. The browser receives the patch and the chooser
keeps the markers written directly at entry.

This happens without a `value-request` write. The separate
[late replay failures](priority-entry-replay.md#what-happened-after-publication)
remain open. This investigation changes only the disposable test fixture.

## A changed endpoint without replay

A Low-to-High change illustrates the failure in both browsers.

| Point in the route | Retained chooser plan | Live chooser | DOM selection and active descendant |
| --- | --- | --- | --- |
| Original published Low, before entry | High | High | High |
| Fixture reconciled entry | High | Low | Low |
| End published High, after settlement | High | High | Low |

The [entry operation](priority-entry-replay.md#comparison) changes five
attributes. It moves `aria-selected` and `data-active` between the two
endpoint options and updates the listbox's `aria-activedescendant`.
The reverse direction shows the same behavior. During later publications
the [renderer compares the previous and next plans](../../cem-elements/src/lib/projection.ts)
and does not read the patched DOM to discover that difference.

## Evidence

Each reused profile runs 24 page-paced single edits with balanced change
and repeat directions. Chromium and Firefox run at 320 and 1280 CSS pixels
wide. The separate 320px fresh-document profiles reload before each trial
in both engines. Light, reduced motion, 900px height, the super-compact
original and normal-density chooser match the
[previous comparison](priority-entry-replay.md). No wait or evaluation
separates the dense edit from Tab and Enter. The probe still verifies
native admission and listbox focus before the next selection key.

| Outcome after entry | Reused trials | Fresh trials | Stale chooser markers at settlement |
| --- | ---: | ---: | ---: |
| Change, no request written | 33 | 19 | 52/52 |
| Change, request written but no dense publication | 5 | 4 | 9/9 |
| Change, dense publication without a conflicting late read | 6 | 0 | 0/6 |
| Change, conflicting late replay | 4 | 1 | 0/5 |
| Intentional repeat | 48 | 24 | 0/72 |

Across **52 changes with no request write**, 61 reused and 35 fresh
publications produced zero marker operations and zero marker mutations.
The final retained plan and live selection were correct in all 52.
Every stale DOM still showed the dense choice. All 48 fresh trials
started aligned. This rules out prior-trial carryover as a requirement.

The five conflicting reads temporarily reversed the live chooser and
recovered by settlement. One reused original remained stale. High still
clipped by 2 CSS pixels in 46 reused and 24 fresh trials. None of these
findings is closed by the marker diagnosis.

When a dense selection reached publication, the transition between plans
produced seven marker operations and seven matching mutation records.
This includes same-value writes on the middle option. A repeat kept the
entry selection. A subsequent change back to the first endpoint produced
another seven operations. The six reused changes with an intervening
dense publication and no conflicting late read all finished aligned.

## How the trace works

The [fixture](../../../tools/cem-components/priority-marker-trace.mjs)
exposes the existing plan cache only inside the disposable processing
worker. After dismissal and settlement, Playwright reads just the listbox
and three options for the recorded plan IDs. The runtime hooks retain
the previous plan ID passed to processing, the marker operations in the
actual patch frames, and the committed plan IDs on both sides of the
synchronous publication. A MutationObserver on the four retained nodes
records entry and publication writes separately.

The [offline audit](../../../tools/cem-components/priority-marker-report.mjs)
matches each publication token with the ordinary write trace, checks the
plan chain and rejects structural replacement or unaccounted mutations.
It applies frame operations to the previous plan and replays mutations
against the DOM separately. The [entry audit](../../../tools/cem-components/priority-entry-replay.mjs)
keeps conflicting request reads distinct from cases where the request
never reached the chooser.

## Reproduction

Run with built dependencies and Playwright browsers. Keep the statuses
and logs even when the strict selection checks fail.

```sh
out=$(mktemp -d)
for engine in chromium firefox; do
  for mode in reuse-320 reuse-1280 fresh-320; do
    set --
    if [ "$mode" = fresh-320 ]; then
      set -- --fresh-reopen
    fi
    path="$out/$mode-$engine"
    status=0
    node tools/cem-components/priority-chooser-probe.mjs "$path" \
      "$engine" "${mode#*-}" keyboard ad042fe9 --ps01=open-chooser-page \
      --candidate=dense-replay --dense-return=single --immediate-reopen \
      --reconcile-entry --trace-writes --trace-markers "$@" \
      > "$path.log" 2>&1 || status=$?
    echo "$status" > "$path.status"
  done
done
node tools/cem-components/priority-immediate-reopen-report.mjs \
  --entry-audit "$out"/*/immediate-reopen.json
node tools/cem-components/priority-native-reopen-report.mjs \
  "$out"/*/immediate-reopen.json
```

Local evidence in `dist/reports/priority-retained-markers-01/` includes
two incomplete pilots. The first observer tried to attach a committed
plan before recording its enclosing publication. This disturbed the
publication and invalidated those traces. The corrected observer reads
the committed handle after the synchronous call returns. The corrected
48 pilot rows remain separate from the 144 comparison rows. All eight
complete profiles saved 24 routes and exited 1 on strict checks. No
earlier failures were replaced.

## Next step

Test a fixture-only correction after a successful chooser publication.
Require the current owner revision, matching live value, retained rows
and the exact outstanding entry markers. Check whether the omitted
marker updates can be restored without touching the original, posting
events, changing queued work or overriding a newer edit. Keep repeats,
intervening publications and conflicting late reads separate. Preserve
the [scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
and stop before shared changes.
