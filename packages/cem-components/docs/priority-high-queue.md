# Priority High consumption after native opening

The [synchronous replay](priority-high-entry.md) inserted a read before
native focus. This experiment instead lets the normal chooser render
task perform the read after `showModal()` returns. It separates natural
observations from a controlled replay of a late attribute publication.

## Method

Each Chromium and Firefox profile uses a fresh page for each trial,
mouse or emulated touch, 320 or 1280 CSS px, Escape or Done and a High
change or Low repeat. The original list captures Low at revision 4.
Both groups relaunch immediately and wait only for visibility before
clicking the calibrated option coordinates.

* Natural trials leave the attributes and queue untouched.
* Controlled trials write the recorded High value and request 1 to
  the chooser after the second native opening. They retain the historical
  provenance and request a render through the behavior context. Normal
  batching, including joining a pending render, remains active. The
  fixture does not call the model directly, flush pending work, delay
  revision 4 or wait for the High read.

The [audit](../../../tools/cem-components/priority-high-queue.mjs)
checks the original capture, first focus, both attribute writes, queue
request, separate render task, guard receipt, normalized assignment,
pointerdown, click, publications and settlement. The chooser guard
requires a current chooser capture. The latest capture here came from
the original. Both guards and native behavior are unchanged.

## Results

All 64 native openings, first list focuses and intended pointer targets
were correct. **No natural High consumption occurred between opening
and pointerdown.** Controlled delivery reproduced the failure in a
real queued task. This demonstrates the consequence of late attributes,
without establishing how often the dialog itself publishes them late.

| Group | High assigned before pointerdown | High changes published once | Low repeats silent |
| --- | ---: | ---: | ---: |
| Natural | 0/32 | 16/16 | 16/16 |
| Controlled queue | 32/32 | 0/16 | 0/16 |

In the controlled group the model consumed 29 fresh requests and
three changed scalars with an already seen stamp. No revision 4 read
restored Low before pointerdown. At pointerdown the live value held
High in all 32 cases. The visible outline and ARIA markers still
indicated Low in 30. In two Chromium 1280px Low trials, one per pointer
type, even the outline and markers had changed to High.

All 16 High clicks went silent, leaving the owner at revision 4 Low.
All 16 Low clicks published an input and change pair and advanced the
owner to revision 5 Low. Two silent High clicks and one extra Low
publication involved repeated stamps. The audit identified 22 revision
4 reads applying Low after pointerdown. Both lists eventually matched
the actual owner in all 32 trials, masking the incorrect event history.

Keep all eight runner failures and the strict audit exit of 1. The
natural group also retained three strict findings for old High scalar
reads following High clicks. Those reads matched the current revision
5 owner and live value. A separate Chromium 1280px touch trial left
the original behind the modal with Low markers and a live High value
at settlement. Preserve the earlier raw evidence independently.

## Next check

Compare a fixture-only chooser guard with the existing guard. Require
a verified newer original capture, exact older request provenance,
the same retained pair and a live chooser already aligned with the owner.
Test fresh reads and scalar repeats separately, including current
requests, mismatched provenance and newer local edits. Keep the
uncontrolled observations separate. Stop before shared changes or
scheduling changes. PS-02 remains blocked.

## Reproduction

Follow the [High replay command](priority-high-entry.md#reproduction)
at baseline `169bb686` with `--replay-high=recorded` and add
`--queue-high` in a fresh directory. Retain raw runner exits and
the strict audit separately.

```bash
node tools/cem-components/priority-low-reopen-report.mjs --queue-high --replay-high=recorded \
  dist/reports/priority-high-queue-01/run*/pointer-launch.json
```
