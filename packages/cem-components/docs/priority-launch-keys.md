# Priority launch keys without intermediate checks

The [launch fixture](../../../tools/cem-components/priority-launch-keys.mjs)
starts each trial on a fresh Light page with a super-compact original
and normal-density chooser. End changes Normal to High. The rapid arm
sends Tab, Enter, Shift+Tab and Home consecutively with Playwright’s
keyboard API. There is no assertion, locator action, explicit wait,
screenshot, evaluation or retry between these keys. The observed control
checks launcher focus and dialog visibility and reads Done focus before
deciding whether to send Shift+Tab. The order alternates by pair.

Both arms retain the [initial local markers](priority-initial-local.md),
owner markers, initial admission, request and scalar guards, late patch
protection and list-only reveal. Neither arm changes native defaults,
render scheduling or batching. Passive listeners record targets through
Home even when focus leaves the expected route. The existing setup
and edit traces still read layout during dispatch. Consecutive browser
commands take time, so these trials cannot establish a timing guarantee.

## Results

**2026-12-21 · All 48 uninterrupted sequences and 48 observed controls
delivered Home to the chooser and published Low once.** The table gives
Enter-to-Home keydown intervals in milliseconds. Each cell covers 12
fresh launches. These are observed ranges under concurrent load.

| Browser | CSS width | Uninterrupted | Observed control |
| --- | ---: | ---: | ---: |
| Chromium 148.0.7778.96 | 320 | 40.8–84.9 | 63–228.2 |
| Chromium 148.0.7778.96 | 1280 | 45.2–80 | 64.1–206.2 |
| Firefox 150.0.2 | 320 | 46–169 | 95–178 |
| Firefox 150.0.2 | 1280 | 44–199 | 83–224 |

All 96 initial edits captured High at owner revision 1. Tab targeted the
original and Enter targeted the launcher. Native opening focused the
chooser, then the existing surface policy focused Done. Shift and reverse
Tab both reached Done after native opening returned. Home reached the
focused chooser with High live and selected. The chooser emitted one
input/change pair and the owner captured Low at revision 2. The guard
rejected eight late High reads in uninterrupted trials and 37 in controls.
Both lists settled on Low throughout. All four runners exited 0.

The [independent audit](../../../tools/cem-components/priority-launch-report.mjs)
rejected 11 altered records and counted injected stale and final marker
mismatches separately. Earlier comparisons reproduced and 6,687 retained
files matched their hashes. Keep all earlier failures, including the
[43 actions before task and modal](priority-task-feasibility.md) and
[hidden selection lag](priority-initial-local.md). This initial launch
sample cannot clear the scheduling stop or establish first-frame agreement.

## Next check

Test uninterrupted mouse and emulated touch activation on the same
guarded fixture at both widths. Prepare coordinates before the burst
and compare trusted hit targets, native opening and owner publication
against observed controls. Stop before scheduling or input changes.
PS-02 remains blocked.

## Reproduction

Use an empty output directory. The disposable page comes from revision
`84735d87`. Run the four profiles separately or concurrently and keep
each raw `launch.json` and any runner errors.

```bash
d=dist/reports/priority-launch-01
for engine in chromium firefox; do
  for width in 320 1280; do
    node tools/cem-components/priority-chooser-probe.mjs \
      "$d/$engine-$width" "$engine" "$width" keyboard 84735d87 \
      --launch-keys --initial-local-markers --trace-initial-dense --initial-admission \
      --owner-markers --initial-home=rapid-immediate --trace-setup --reveal-chooser \
      --trace-chooser-geometry --protect-silent-repeat --active-markers \
      --correct-repeat-markers --protect-late-markers --correct-dense-markers \
      --trace-dense-markers --second-return --trace-writes --candidate=dense-replay \
      --original-replay=guard --late-chooser=guard --reopen-scroll=reveal \
      --close-reconcile=apply --dense-scalar=guard --ps01=open-chooser-page \
      --dense-return=single --correct-markers --trace-markers --immediate-reopen \
      --reconcile-entry --guard-dense-edits
  done
done
node tools/cem-components/priority-launch-report.mjs "$d"/*/launch.json
```

The shared fixture flags install the existing guards. The launch route
ends after Home and settlement. It does not perform a second return.
