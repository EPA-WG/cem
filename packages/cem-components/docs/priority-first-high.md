# High on the original Priority list after dismissal

The [offline audit](../../../tools/cem-components/priority-first-high-report.mjs)
examined 64 retained 320px trials across Chromium and Firefox, mouse
and emulated touch. The [Low replay](priority-return-low.md) supplied
32 trials and the [dialog guard](priority-dialog-guard.md) supplied 32.
All three High mismatches occurred in the earlier set. The guarded set
did not reproduce the plain scalar read in this interval, so it cannot
establish that the request guard prevents that separate failure.

## Timeline

Each cell gives the live value followed by the selected, active and
active-descendant markers. All three closed at revision 3 Normal with
five marker changes. The launcher received focus with Normal in both
places. At reverse focus and pointerdown the outlined row matched the
markers and was inside the visible list. Pointerdown, pointerup and the
trusted click all targeted Low and recorded the same state.

| Saved profile and zero-based row | Dismissal | Reverse focus | Low click | Low captured |
| --- | --- | --- | --- | --- |
| Chromium touch 0, control | Escape | Normal / Normal | High / Normal | Yes |
| Chromium touch 6, replay at list focus | Escape | Normal / Normal | Low / High | No |
| Firefox mouse 5, replay at launcher focus | Done | Low / High | Low / High | No |

The focus sample precedes the focusin replay in Chromium row 6.
Firefox already showed High when Tab was pressed with Shift held.
These are event-time DOM and geometry samples. They do not establish
frame presentation or screen reader output.

## Two paths from the initial High edit

**Plain scalar.** The revision 1 owner snapshot wrote High to the
original during setup. No later value attribute write intervened.
In Chromium row 0 the queued model read ran after reverse focus.
It had no request stamp. It changed live Normal to High and produced
a revision 3 High snapshot that never published. The markers stayed
Normal. Clicking Low changed five markers, emitted input and change
and reached revision 4 Low.

The [scalar guard](../../../tools/cem-components/priority-late-chooser.mjs)
recorded no origin and marked the read ineligible. Starting the trace
clears its stored scalar. The setup handoff restores chooser provenance
and explicitly excludes original writes. The later dialog request
guard requires a stamp, which this read lacked.

**Worker publication.** In both other rows the original had already
taken a High snapshot at revision 1. Its worker patch published at
revision 3 after the injected revision 2 request changed live Normal
to Low. The seven recorded writes applied High to the retained rows.
Firefox published between Shift and Tab. Chromium published after
reverse focus. Neither click changed markers or advanced the owner.
The plain High model assignment in each trace came after the click.

The [existing protection](../../../tools/cem-components/priority-dense-marker-correction.mjs)
requires the live original to agree with the current owner before
restoring markers. Low disagreed with Normal in both cases. The traces
do not identify the first failed predicate. Five other late High
patches received five corrective writes each, one in the earlier set
and four in the guarded set. Keep that consistency check in place.

## Reproduction

Run from the repository root with the retained profiles. The audit
exits 1 for the three exposed failures. Eight altered traces were
rejected. All 110 manifest entries matched and the previous return and
reopening audits reproduced byte for byte, including the 29 older High
reads matching revision 5.

```bash
d=dist/reports/priority-dialog-guard-01
node tools/cem-components/priority-first-high-report.mjs \
  dist/reports/priority-return-low-01/*-320-*/pointer-launch.json \
  "$d"/chromium-320-*/pointer-launch.json "$d"/verified/firefox-320-*/pointer-launch.json
```

## Next check

Test preserving the verified original scalar's revision across the
setup boundary in the fixture only. Replay the unstamped High read
after reverse focus with the handoff off and on. Check legitimate
current writes, missing provenance and newer original edits. Keep
both request guards and the marker agreement requirement. Stop before
changing shared behavior or scheduling. PS-02 remains blocked.
