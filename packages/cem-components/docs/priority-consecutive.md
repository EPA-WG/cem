# Consecutive keyboard edits in the Priority chooser

**When both keys reached the open chooser, all 528 sequences published
both requested changes and retained the third value at settlement.**
In 106 of these sequences Chromium still showed the previous ARIA
markers and outline at the third key. All 51 relative arrows in that
condition moved from the new value. The [active-list agreement requirement](../../../docs/cem-paired-selection-contract.md#revision-and-interaction-boundaries)
remains unmet.

## What the third key distinguishes

The [fixture](../../../tools/cem-components/priority-guarded-entry.mjs)
extends the [second-choice comparison](priority-keyboard-changes.md).
The first key on the original selects Low or High from Normal. Tab and
Enter activate the launcher. Current focus and explicit Done use Shift+Tab
to enter the list, while explicit listbox focus takes the next key directly.
The test sends two chooser selection keys and Escape without a wait,
screenshot, focus call or retry between them. Reverse Tab after the
existing page settlement checks focus return without changing the value.

| First choice | Second key and value | Relative third key and value | Absolute third key and value |
| --- | --- | --- | --- |
| Low | End → High | ArrowUp → Normal | Home → Low |
| High | Home → Low | ArrowDown → Normal | End → High |
| Low | ArrowDown → Normal | ArrowDown → High | End → High |
| High | ArrowUp → Normal | ArrowUp → Low | Home → Low |

In all four relative cases, applying the arrow to the first row would
give a different answer. For example, after Low → High, ArrowUp from Low
would stay at Low. From High it selects Normal. The absolute keys test
direct targeting. The Normal rows also compare the same destination.
This is consistent with [choice-select movement](../../cem-elements/src/lib/choice-select-capability.ts)
using the capability's active index. The probe observes events and state,
without inspecting that private index.

## Results

Each profile alternates the first endpoint, then switches between relative
and absolute keys every two sequences. There are three repeats per
endpoint and third-key type in each 12-row profile. Each accepted key must
reach the modal list and produce one input, one change and one matching
owner publication before the following key. Independent checks cover the
event origin and order, revisions, selected values, active descendant,
outline, viewport, native return and both lists at settlement.

| Browser | Third key | Both accepted | Previous markers at third key | Final value retained |
| --- | --- | ---: | ---: | ---: |
| Chromium | Arrow | 132/144 | 51 | 132/132 |
| Chromium | Home or End | 132/144 | 55 | 132/132 |
| Firefox | Arrow | 129/144 | 0 | 129/129 |
| Firefox | Home or End | 135/144 | 0 | 135/135 |

In exactly the 106 stale cases, the third key preceded completion of the
second queued pair update. The live value, selected index and selected
values matched the second choice. The selected row, active row, active
descendant and computed outline still identified the first. This occurred
after both kinds of second edit, including 27 arrows following a return to
Normal and 24 following an endpoint change.

At Escape, close and launcher focus, the chooser lagged in 131 accepted
Chromium sequences. The dense original agreed at close and focus return
in all 528 accepted sequences. Both lists agreed at settlement. All 576
child waits completed with retained rows and no participant diagnostics.

### Missed entry

All 48 second-key misses occurred during rapid setup with ordinary
processing. That arm accepted both edits in 96/144 sequences. Rapid
setup with the eligible shortcut and both settled setups each accepted
144/144. The earlier first-task timing failures remain open.

Of the missed second keys, 22 went to the original list, 20 to the
launcher and six to Done. Three of those launcher sequences opened in
time for the third key to reach the chooser. Only one published the
intended third value. In 19 of the 48 misses, the final value matched
the expected result anyway, including 15 where the original handled both
changes. None of those cases counts as consecutive chooser editing.

### Other strict checks

Only 85/576 sequences passed every assertion. The following findings
overlap and remain in the raw verdicts.

- All 392 accepted sequences containing an arrow took the ordinary
  chooser render path for that edit. They retained the selection-only
  scope, extra-render and request-accounting failures described in the
  [second-choice results](priority-keyboard-changes.md#selection-and-scheduling).
- High extended 2 CSS pixels below the list viewport at the third key
  in 23 accepted sequences, 12 in Chromium and 11 in Firefox. Only one
  overlapped stale markers. The first-focus reveal does not establish
  visibility after another edit. All 23 occurred in the relative arm,
  measured before that arrow acted. The fixed key order does not isolate
  scroll history.
- One accepted Chromium sequence recorded a page scroll event after
  Enter. Launcher focus had already changed the offset from 1626 to 2080
  CSS pixels before Enter. The observed offsets through close and return
  stayed at 2080. Preserve the event failure separately from the offset
  evidence.

These are DOM, event and computed-style observations. They do not
establish physical paint or spoken announcements. No production behavior
changed. Native activation, dismissal, focus return, batching, child
readiness, queued updates, selection, dense sizing and supplemental
tooltips remain intact. Preserve the [scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
and earlier raw failures.

## Next step

Compare the same consecutive keys on the unmodified chooser after it is
open, with the first selection established before the burst. Record
markers, row visibility and publications without the pairing or render
shortcuts. Use that control to determine which findings also occur with
ordinary single-list editing. Keep rapid modal entry as a separate open
issue. Stop before changing update timing, key handling or focus policy.

## Reproduction and retained evidence

Use the playground build from the repository root. The 48 profiles used
Chromium 148.0.7778.96 and Firefox 150.0.2, Light at 320 × 900 CSS pixels
with reduced motion, a super-compact original and normal-density chooser.
The settled setup drains Normal **before** the first key. In both setups
the chooser edits run at full speed.

```sh
out=$(mktemp -d)
engine=chromium             # also firefox
focus=listbox               # also current and done
processing=observe          # also skip
edit=normal                 # also opposite
set -- --ps01=guarded-entry --scalar=guard --metadata=skip --entry-scroll=reveal \
  --processing="$processing" --initial-focus="$focus" --entry-edit="$edit" --consecutive
node tools/cem-components/priority-chooser-probe.mjs "$out/rapid" "$engine" 320 keyboard 14dc8f32 "$@"
node tools/cem-components/priority-chooser-probe.mjs "$out/settled" "$engine" 320 keyboard 14dc8f32 "$@" --settle-normal
node tools/cem-components/priority-change-report.mjs "$out"/*/ps01.json
```

Capture exit codes independently. The [offline report](../../../tools/cem-components/priority-change-report.mjs)
checks the saved verdicts before grouping the results. The groups track
the second key, and the consecutive section distinguishes third-key
outcomes. Review the two-key and three-key runs separately.

Local evidence sits in `dist/reports/priority-consecutive-01/`.
All 48 matrix profiles exited 1 after saving all 576 rows.
The two preliminary 12-row profiles used a combined outline and visibility
check and remain separate. Replay also verified 1,392 earlier keyboard
rows and 32 readiness controls without rewriting them.
