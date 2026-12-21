# Original Priority list markers at native close

The [live guard comparison](priority-dense-live.md) found correct settled
values with stale selection markers. This trace follows the original list
through **both** native closes. It leaves the shipped runtime, demo and
styles unchanged.

## What happens

Close reconciliation can change five DOM attributes without advancing
the worker's retained plan. It moves `aria-selected` and `data-active`
from one option to another and changes the list's `aria-activedescendant`.
A subsequent render compares its new plan with the retained plan. When
both plans already name the requested option, the patch contains no
marker operations. The DOM can keep the other option selected through
settlement, even after the correct render publishes.

Three zero-based trials from `fresh-on-chromium-320` illustrate the timing.

| Trial | Observed sequence |
| --- | --- |
| 0 | The first close marked High while the plan stayed Low. The second close already saw High and wrote nothing. Final Home selected Low. Token 19 published Low against Low with no marker operations, leaving High marked. |
| 3 | Token 11 advanced the plan to Low. The reopened chooser repeated High. The second close marked High while the plan stayed Low. Final Home returned to Low. Token 19 again left High marked. |
| 8 | The second close returned High. Token 15, prepared at revision 3, published Low after close at revision 4 and before Home. Home then chose Low, so the markers agreed at settlement despite being stale at keydown. |

The third case concerns a late patch before interaction. A correction
restricted to the final publication would leave that earlier interval
untouched.

## Results

Chromium 148.0.7778.96 and Firefox 150.0.2 completed 240 keyboard trials
across ten profiles. The reused pages covered 320 and 1280 CSS px, with
and without vetoes. Fresh pages covered 320 CSS px. The Light theme,
reduced motion and keyboard timing matched the prior comparison.

**All 54 settled original-list mismatches had the same final sequence.**
The worker took a snapshot at the final revision after the dense key,
published the intended option and sent no marker operations. In 28 cases
the stale DOM attributes came from the first close. In 26 they came from
the second. No settled original mismatch came from a stale final plan or
from markers already stale at the start.

| Reopened chooser | Final dense key | Trials | Stale at key | Stale at settlement | From first close | From second close |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Change | Change | 60 | 6 | 47 | 28 | 19 |
| Repeat | Change | 60 | 0 | 7 | 0 | 7 |
| Change | Repeat | 60 | 5 | 0 | 0 | 0 |
| Repeat | Repeat | 60 | 0 | 0 | 0 | 0 |

In all 11 pre-key failures an older snapshot published a marker patch
after the second close and before the final key. All 11 recovered by
settlement. Five trials started with different original plans and DOM
markers. None retained that initial divergence through settlement.

The audit matched 483 original publications to 1,024 recorded snapshots.
Of those publications, 340 each wrote seven marker attributes, including
unchanged values, and 143 wrote none. The 2,380 patch operations matched
the observed mutations exactly. Reconciliation separately wrote 1,095
attributes at first closes and 620 at second closes. Every observed marker
mutation was accounted for.

### Interaction checks and retained failures

- All 120 final changes published once and all 120 repeats stayed silent.
  Both live values settled correctly in every trial. The chooser scalar
  guard blocked two conflicts. No dense-to-dense conflict occurred in
  this run. Keep the [earlier comparison](priority-dense-live.md) separate.
- All 480 admitted closes returned to the launcher with the correct
  selection. All 192 vetoes preserved the modal route. List-only reveal
  moved the chooser 120 times and kept page and ancestor offsets steady.
  All reopened choices were visible at their selection key. High was
  clipped at the admitted Escape in two veto trials, Chromium 1280 trial
  4 and Firefox 320 trial 16.
- All ten strict runs exited 1 with 24 failed sequences each and no browser
  errors. All 240 kept the pre-reconciliation closed-selection failure.
  Initial checks also recorded 28 visibility, ten opening selection and
  eight first-key selection failures. The first page sample disagreed in
  106 trials. At settlement 60 trials had marker failures, 54 on the
  original and ten on the chooser with four on both.
- The audit rejected 14 altered traces. Prior reports reproduced byte for
  byte and all 5,514 retained files matched their hashes. The earlier 157
  marker failures and all previous raw findings stay open.

## Evidence boundary

The [trace](../../../tools/cem-components/priority-marker-trace.mjs)
records both closes, committed plan IDs, patch operations and mutation
records for the retained listbox and its three options. It reads the
worker's existing plans after the keyboard route. The chooser's existing
marker correction runs only on the chooser. No original marker repair
is added.

The [audit](../../../tools/cem-components/priority-dense-marker-report.mjs)
matches each published token to its original snapshot. It replays the
planned operations on the old plan and actual mutations on the DOM,
including separate close-time writes. It checks all sampled selected and
active rows and ARIA descendants against that history. A mismatch is
attributed to the last close that changed markers and left the DOM
different from the plan. A later complete patch clears that attribution.
Unpublished snapshots contribute no DOM operations.

Both request guards, both scalar checks, entry and close reconciliation,
vetoes and list-only reveal remain enabled where applicable. Native focus,
activation, dismissal, selection, normal batching and queued processing
are unchanged. Supplemental tooltips and density rules are untouched.

## Reproduction

Use the [live comparison commands](priority-dense-live.md#reproduction)
with a new output directory, revision `f12eafee`, only the `on` arm and
the additional `--trace-dense-markers` flag. Run the same second-return
report. Each interaction group's `original` object lists the counts
and trial indices. The separate scalar replay is unnecessary for the
marker audit. Keep raw logs and strict exits with the traces.

Local evidence is under `dist/reports/priority-dense-markers-01/`.

## Next step

Test a fixture-only correction after successful publication when the
original's plan and live selection agree with the latest captured dense
edit, the patch contains no marker operations and the DOM still has the
recorded close-time markers. Refuse stale revisions, changed nodes and
unrelated writes. Keep late patches before the key and chooser failures
separate. Stop before shared behavior or [scheduling changes](../../../docs/cem-paired-selection-contract.md#scheduling-constraint).
