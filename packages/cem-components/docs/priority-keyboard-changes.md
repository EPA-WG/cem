# Rapid second choices in the Priority dialog

**All 504 accepted changes survived settlement. Another 37 keys
changed the original list while the chooser was still preparing.**
Those 37 produced the expected final selection on both lists despite
missing the intended control. A final-value assertion alone would miss
the delivery failure.

## What the fixture measures

The [guarded keyboard fixture](../../../tools/cem-components/priority-guarded-entry.mjs)
uses the three [focus routes](priority-initial-focus.md). The current and
Done arms require Shift+Tab to enter the listbox. The listbox arm sends
the second edit directly after Enter. Each profile alternates Low and High
as the first edit, six times each.

| Starting value | First key | Opposite endpoint | Return to Normal |
| --- | --- | --- | --- |
| Normal | Home → Low | End → High | ArrowDown |
| Normal | End → High | Home → Low | ArrowUp |

The fixture seeds Low and drains that setup before recording each Normal
click. This keeps the next calibration from becoming a no-op after a
successful return to Normal. Every profile checks the Normal publication.
The settled setup also drains it before the first key. The rapid setup
allows that work to remain pending. Neither inserts a wait between the
first key, Tab, Enter, optional Shift+Tab, second edit and Escape.

After the existing page settlement, Shift+Tab checks return to the dense
original. There is no third selection change to mask the second result.
The fixture checks actual key targets, input and change events, owner
publications, the close boundary, launcher focus and both settled lists.
Accepted means the key reached the modal list and produced the requested
value in an input/change pair and one owner publication before Escape.
The replay also checks the full saved verdict, including failures.

## Delivery

Each cell counts accepted edits out of 24 attempts across Chromium and
Firefox. Ordinary processing and the [eligible processing shortcut](priority-processing.md)
both retain queued pair updates and native child readiness.

| Setup | Processing | Second edit | Current | Done | Listbox |
| --- | --- | --- | ---: | ---: | ---: |
| Rapid | Ordinary | Opposite | 14 | 14 | 9 |
| Rapid | Ordinary | Normal | 14 | 12 | 9 |
| Rapid | Shortcut | Opposite | 24 | 24 | 24 |
| Rapid | Shortcut | Normal | 24 | 24 | 24 |
| Settled | Ordinary | Opposite | 24 | 24 | 24 |
| Settled | Ordinary | Normal | 24 | 24 | 24 |
| Settled | Shortcut | Opposite | 24 | 24 | 24 |
| Settled | Shortcut | Normal | 24 | 24 | 24 |

All 72 missed edits involved the pending Normal render. Of these, 37
reached the original, 30 reached the launcher and five reached Done.
All 35 button hits moved the page. Escape preceded opening in 53 cases.
Twenty-nine dialogs remained open until recorded cleanup and 24 never
opened. The eight raw clipping failures followed edits on the original.
By first modal focus the selected row had changed and was visible. The
fixture still scored the initially expected High row as clipped.

## Selection and scheduling

Every key that reached the modal list published the requested value.
Both lists agreed at settlement for all 253 endpoint changes and all
251 returns to Normal. No accepted edit was overwritten at settlement.
The dense original agreed at close and launcher focus in all 504 cases.

| Browser | Accepted | Close before second pair update | Old chooser markers at close |
| --- | ---: | ---: | ---: |
| Chromium | 249 | 165 | 165 |
| Firefox | 255 | 0 | 0 |

In those same 165 Chromium cases, the chooser's live value and selected
values had changed, but its selected row, active row and active descendant
still identified the first choice at Escape, close and launcher focus.
This happened for 93 endpoint changes and 72 returns to Normal. The only
modal animation frame sampled after an accepted edit also showed the old
outline, during a Chromium return to Normal. The other attempts provide
no post-edit modal frame evidence.

One Chromium Home press also preceded the **first** pair update. With
settled Normal, direct listbox focus and eligible processing skipped,
End published High at revision 42 and Home published Low at revision 43.
The task started after the close boundary and applied revision 43.
Preserve this scheduling failure even though the value survived.

The [selection-only guard](../../../tools/cem-components/priority-selection-only.mjs)
recognizes trusted Home and End on this retained list. It excludes
ArrowUp and ArrowDown. All 251 accepted returns to Normal requested
the ordinary chooser render. Keep the three failures for selection-only
scope, the extra render and metadata request accounting. That last check
compares all requests with non-skipped metadata batches, so the separate
selection request also trips it. These failures overlap. No guard was
widened.

160 of 576 whole sequences passed all assertions. The [PS-01 scheduling
stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
and earlier same-choice, pointer and lost-edit failures remain open.
These measurements do not establish physical paint or spoken output.
Production focus, native defaults, batching, queued updates, selection,
readiness, dense sizing and supplemental tooltips are unchanged.

## Next step

Test consecutive edits in the same open chooser. Send a third selection
key before Escape, comparing a relative arrow with an absolute Home or End.
Record the live value, active descendant, selected row and actual event
origin at the third key. Determine whether a stale marker changes the next
edit. Keep missed entry separate and stop before changing the shortcut,
scheduling, focus or native key handling.

## Reproduction

Run from the repository root with the playground build. Use a fresh
output directory per invocation. The matrix used Chromium 148.0.7778.96
and Firefox 150.0.2 at 320 × 900 CSS pixels, Light and reduced motion.
The original was super-compact and the chooser used normal density.

```sh
out=$(mktemp -d)
engine=chromium             # also firefox
focus=listbox               # also current and done
processing=observe          # also skip
edit=normal                 # also opposite
set -- --ps01=guarded-entry --scalar=guard --metadata=skip --entry-scroll=reveal \
  --processing="$processing" --initial-focus="$focus" --entry-edit="$edit"
node tools/cem-components/priority-chooser-probe.mjs "$out/rapid" "$engine" 320 keyboard 867e17dc "$@"
node tools/cem-components/priority-chooser-probe.mjs "$out/settled" "$engine" 320 keyboard 867e17dc "$@" --settle-normal
node tools/cem-components/priority-change-report.mjs "$out"/*/ps01.json
```

Capture exit statuses separately. The [offline report](../../../tools/cem-components/priority-change-report.mjs)
accepts complete profiles and verifies replay against the saved rows.
A successful replay confirms the recorded outcomes including failures.
Local logs, statuses and raw traces are under
`dist/reports/priority-keyboard-changes-01/`. All 48 matrix profiles completed,
with 39 exiting 1 and nine exiting 0. The two preliminary 12-row pilot
profiles remain separate. Replay also checked 816 historical keyboard
rows and 32 separate readiness controls without rewriting them.
