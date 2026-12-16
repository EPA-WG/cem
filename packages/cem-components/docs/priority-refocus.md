# Testing a pending select focus request at render completion

**The launcher kept focus in all 252 guarded sequences where focus
returned to it.** Without the guard, the select took focus back in 115
of 256 returns. Four additional guarded sequences missed the opening
and never reached a valid return. They remain failures. All ten guarded
control replacements restored focus. No shared runtime or component
changed.

## Test boundary

The [previous trace](priority-focus.md) identified a pending request made
when the original list had focus. The [fixture](../../../tools/cem-components/priority-focus.mjs)
checks the active element just before the shared select's rendered hook
consumes that request. Both arms serve an instrumented copy of the built
select module on a disposable page.

- Observe records the outside destination and allows the original call.
- Guard clears only a pending request when a connected element outside
  this select owns focus. It leaves the existing path intact for focus
  inside the host and for a missing active element, document body or
  document element. Removing the old control during replacement can leave
  focus on the body until the replacement is ready.

The fixture does not redirect focus, intercept keys or change the native
dialog. It retains normal event batching, queued pair updates, child
settlement, dense originals, native selection and supplemental tooltips.
The body fallback was tested with real replacements. A deliberate focus
transfer to the document body remains outside this evidence.

## Keyboard comparison

The gallery at `dc60c790` used Light at 320 CSS pixels, super-compact
page density and a normal-density chooser. These are **whole sequences
passed**, including events after focus returned. Each row combines both
browsers. The focus-only result above counts the interval from launcher
return to Shift+Tab separately.

| Schedule | Observe | Guard |
| --- | ---: | ---: |
| Release original render while modal is open | 8/8 | 8/8 |
| Release after Escape, before Shift | 0/8 | 8/8 |
| Release between Shift and Tab | 0/8 | 8/8 |
| Immediate Shift+Tab, no hold | 45/48 | 48/48 |
| Let queued work finish after Escape, no hold | 0/48 | 48/48 |
| Gallery without pair hooks, immediate entry | 0/24 | 19/24 |
| Gallery without pair hooks, wait for native opening | 0/24 | 24/24 |
| Existing guarded routes, settle before reopening | 44/44 | 44/44 |
| Immediate reopening | 8/22 | 8/22 |
| Immediate reopening with selection-only updates | 20/22 | 18/22 |

All three immediate Shift+Tab observation failures occurred in Firefox.
The original list took focus 35, 37 and 50 ms after launcher return.
One call occurred between Shift and Tab. The same three event paths
were previously established only from historical focus events.

Keep the remaining guard failures distinct from stale refocus.

- **Five Firefox gallery rows** sent the modal edit before the chooser
  opened. In four, Escape also arrived too early and the dialog stayed
  open. The fifth still completed the return. One Chromium observation
  row also missed initial delivery. The separate wait-for-open comparison
  preserves the rapid results.
- **Fourteen immediate reopens** missed the next edit in each arm.
  In the selection-only comparison, two more guarded Firefox presses
  arrived outside the modal during native waits for artifact and revision
  marker updates. The reverse edit had already reached Priority in both.
  No change to readiness or scheduling was tested.
- **Two selection-only delay checks** in each arm never reached the
  requested chooser delay. Keep the raw failures and the earlier
  [scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint).

## Replacement and transfer controls

The [independent Reviewer fixture](../../../tools/cem-components/priority-refocus-contract.mjs)
uses a grouped select and a temporary native text field. Both browsers
passed all 12 guarded checks and 10/12 observation checks.

Each browser replaced five focused controls across dropdown, listbox
and radio presentations. The old element disconnected and the new
control received focus. Dropdown opening and Escape, list Home and End,
the checked radio and native arrow navigation also passed. In both
Tab and pointer transfers the guard left focus and the backward text
selection in the destination field. Observation pulled focus back to
the listbox in all four transfers.

The eight separate Light and forced-color readiness samples passed
across both browsers and arms. A held label render kept the launcher
busy and focused until settlement. Native opening exposed the new name
and Escape returned focus. All 73 focused regression tests passed.
Nx flagged the cached `@epa-wg/cem-ml:build` and `cem_ql:build:wasm`
prerequisites as flaky.

## Next decision

Decide whether to adopt the narrow outside-focus check in the
[shared select capability](../../cem-elements/src/lib/choice-select-capability.ts)
with permanent regression tests for outside transfers and real control
replacement. Keep early keyboard delivery, the pre-task finding and
native readiness separate. The fixture grants no production approval.

## Reproduction and retained evidence

Use built dependencies and fresh directories. Collect failed profiles
independently. The probe saves the rows and exits nonzero on failures.

```sh
out=$(mktemp -d)
probe=tools/cem-components/priority-chooser-probe.mjs
for browser in firefox chromium
do
  for arm in observe guard
  do
    for mode in focus-return focus-guarded focus-rapid focus-after-close focus-page focus-page-ready focus-contract guarded guarded-reopen selection-reopen
    do
      node "$probe" "$out/$browser-$mode-$arm" "$browser" 320 keyboard dc60c790 --ps01="$mode" --refocus="$arm"
    done
    node "$probe" "$out/$browser-views-$arm" "$browser" 320 fine dc60c790 --ps01=selection-views --refocus="$arm"
  done
done
```

Local reports are under `dist/reports/priority-refocus-01/`. Use `matrix-*`
except for the four incomplete gallery profiles. The `complete-*` runs
save the failure and close any stranded dialog between rows. Use
`ready-*` for the separate opening wait, `children-*` for replacement
and transfers and `views-*` for readiness. The two `pilot-*` reports
sampled focus before the newly created radios settled. The final check
waits for those controls and verifies the checked radio explicitly.
All partial results remain separate. Replay checked 560 comparison and
control rows and the 248 earlier focus summaries.
