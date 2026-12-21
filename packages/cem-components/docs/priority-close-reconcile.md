# Dense Priority selection on native close

The [reopening comparison](priority-reopen-scroll.md) exposed stale dense
selection at the launcher after all 120 rapid chooser changes. This fixture
checks the original at both native returns, through immediate Shift+Tab
and at the next edit. It also traces queued assignments after focus returns.

## Closing and cancellation

The [disposable page](../../../tools/cem-components/priority-open-chooser.mjs)
observes the cancelable `cem-before-close` request. Only the native closing
`beforetoggle` invokes reconciliation, while the modal is still open. It
reads the captured owner value and checks the same retained lists, options
and owner bindings used at entry. If necessary, it calls the original's
silent setter with the redundant render from that setter suppressed. It
aligns the retained rows' selected and active markers and listbox active
descendant. Observe takes the same samples without reconciling.

The cancellation arm prevents the first `cem-before-close` on each opening.
The probe presses the same endpoint again and retries Escape. The
[audit](../../../tools/cem-components/priority-close-reconcile.mjs) checks
that the veto keeps focus inside the modal, the repeat reaches the chooser
without another publication, and exactly one admitted close and one
`cem-close` follow. It checks focus, revision, scroll offsets, requests,
silent updates, row bounds and computed selection outline independently
from final settlement. These samples do not establish physical paint or
spoken output.

Both request guards, marker correction, list-only reveal, readiness waits
and queued work remain active. No focus transfer, dismissal, queue flush
or extra wait implements reconciliation. The shipped runtime, demo,
selection, sizing and supplemental tooltips are unchanged.

## Browser results

Chromium 148.0.7778.96 and Firefox 150.0.2 used Light, reduced motion,
900px height, the super-compact original and normal-density chooser. Reused
pages cover 320 and 1280 CSS pixels wide. Fresh pages reload at 320px before
each trial. The first choice retains its page wait. After admitted Escape,
Shift+Tab, the dense edit, Tab and Enter run without settlement. The probe
checks native visibility and focus before the reopened choice. Open-dialog
controls separately wait for publication before the second Escape.

**With reconciliation enabled, the original agreed with the captured
selection at all 672 launcher returns and all 336 immediate dense edits.**
The live value, selected index and values, selected and active rows,
active descendant, row visibility and computed outline all agreed.

| Route | First launcher | Dense focus | Dense key | Second launcher |
| --- | ---: | ---: | ---: | ---: |
| Reused, observe | 2/96 | 13/96 | 20/96 | 44/96 |
| Reused, apply | 96/96 | 96/96 | 96/96 | 96/96 |
| Fresh, apply | 48/48 | 48/48 | 48/48 | 48/48 |
| Reused, veto and retry | 96/96 | 96/96 | 96/96 | 96/96 |
| Open-dialog control, apply | 96/96 | 96/96 | 96/96 | 96/96 |

In observe, the first return had 94 stale marker sets. At the second return
all 48 changed endpoints still showed the prior live value. Four repeats
had stale markers. With reconciliation the first return required 300
marker repairs. The second required 120 silent setters on changes and
154 marker repairs across changes and repeats. These counts can overlap.

All 192 vetoes kept the chooser modal and focused. Each intervening repeat
was silent and each retry closed once. Across all 432 routes the reopened
chooser published 216 changes and kept 216 intentional repeats silent.
All 36 conflicting chooser requests were skipped. List-only reveal kept
the selected row visible on reopening. Both lists agreed after settlement
in every trial, with retained nodes and no runtime diagnostics or page errors.

## Two reversals after focus return

In Chromium, reused 1280px trial 21 and fresh 320px trial 9 (zero-based)
both returned to Low and then temporarily reverted to High.

1. The dense edit captured High. The owner published that scalar on the
   original before the next chooser edit. Its model had yet to consume it.
2. The chooser captured Low. Native closing reconciliation restored Low
   before focus returned. The launcher sample and close event both showed Low.
3. The original then consumed the old High scalar with no `value-request`.
   Neither request guard covers this assignment. The captured Low request
   restored the live value before the page-wait sample.

The audit matches both earlier owner render tokens and the later recovery
requests. These traces establish a live reversal. They do not establish
whether a user could act during that interval.

All 18 profiles exited 1 on the retained strict checks. All 432 closed
chooser samples were stale before opening reconciliation. Initial opening
also had 49 clipped selections and one stale marker set on reused Firefox
at 1280px. These initial samples precede the closing intervention.

## Reproduction

Use the existing browser builds and a new directory. Preserve strict
failure statuses separately from the close audit.

```sh
out=$(mktemp -d)
for engine in chromium firefox; do
  for width in 320 1280; do
    for profile in reuse-observe reuse-apply reuse-veto fresh-apply open-apply; do
      if [ "$profile-$width" = fresh-apply-1280 ]; then continue; fi
      set --
      case "$profile" in
        fresh-*) set -- --fresh-reopen ;;
        open-*) set -- --inspect-open ;;
      esac
      path="$out/$profile-$engine-$width"
      status=0
      node tools/cem-components/priority-chooser-probe.mjs "$path" "$engine" \
        "$width" keyboard 49af7d79 --ps01=open-chooser-page --dense-return=single \
        --trace-writes --candidate=dense-replay --original-replay=guard \
        --late-chooser=guard --reopen-scroll=reveal --close-reconcile="${profile#*-}" \
        --correct-markers --trace-markers --immediate-reopen --reconcile-entry \
        "$@" > "$path.log" 2>&1 || status=$?
      echo "$status" > "$path.status"
    done
  done
done
node tools/cem-components/priority-immediate-reopen-report.mjs \
  --entry-audit "$out"/*/immediate-reopen.json
node tools/cem-components/priority-original-replay-report.mjs "$out"/*/immediate-reopen.json
node tools/cem-components/priority-native-reopen-report.mjs "$out"/*/immediate-reopen.json
```

Local evidence is under `dist/reports/priority-close-reconcile-01/`.
All previous failures remain open.

## Next step

Test a fixture-only revision check when the original consumes a changed
plain scalar without a request. Match the originating dense capture and
owner render token. Verify that current writes still apply and a stale
write cannot undo a newer chooser edit after return. Retain cancellation,
both request guards, list-only reveal and ordinary queued work. Stop before
shared behavior or [scheduling decisions](../../../docs/cem-paired-selection-contract.md#scheduling-constraint).
