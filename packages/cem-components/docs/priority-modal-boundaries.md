# Priority selection at native modal entry and return

**Isolated test only. PS-02 stays blocked.** The chooser can admit an
immediate first edit before the queued selection update runs. A second
opening has a different obstacle. The browser can deliver the next edit to
the page while ordinary child preparation is pending, before the proposed
entry hook runs.

The [PS-01 report](priority-task-feasibility.md) retains the queued-only
comparison. The [design](../../../docs/cem-paired-selection-contract.md)
still requires the live, visible and ARIA selections to agree before
interaction. This experiment grants no production scheduling exception.

## What changed on the disposable page

Both variants keep the ordinary task queue, bubbling change capture, native
dialog preparation, cancellable close and focus return. They reuse PS-01's
queued pair update without making native opening wait for that extra task.

- **Boundary only** reads the latest scalar and reconciles the chooser
  immediately before native `showModal()`. The native closing `beforetoggle`
  reconciles the original after close admission and before the browser
  exposes it. Each operation uses the real silent setter when needed,
  suppresses the redundant render from that setter and updates only the
  retained rows' selection, active markers and listbox active descendant.
- **Guarded** adds a test double on these specific nodes. It rejects writes
  to the bound value and the three marker attributes when the requested
  value contradicts the current selection. It leaves other attributes and
  all prototypes alone. This assumes the pilot's fixed options and active
  row following selection. It cannot establish revision provenance, handle
  arbitrary authors or replace a runtime publication guard.

The [fixture](../../../tools/cem-components/priority-task.mjs) records the
state on both sides of each operation. It checks the untouched list, revision,
modality, first entry and return focus, actual trusted targets, ordered
input/change and owner captures, retained options, settlement and reopening.
No event is replayed. No edits were made to application or demo code.

## Original PS-01 routes

| Variant | Rapid passed | Synchronized passed | Rapid first action in chooser before queued task |
| --- | ---: | ---: | ---: |
| Boundary only | 182/212 | 212/212 | 37 |
| Guarded | 211/212 | 212/212 | 38 |

All first chooser presses and edit keys in these 848 sequences arrived
with the native modal open. The selected list agreed with the owner after
each entry and return operation. The guarded variant corrected disagreement
on 51 rapid entries and 65 rapid returns. No first animation-frame sample
before the second edit showed stale selection. Two callbacks in the first
variant and five in the guarded variant came after input and cannot show
the initial selection.

These runs used the committed page at `af307087`, Light, a super-compact
page and the normal-density chooser. Chromium and Firefox used both 320 and
1280 CSS pixels. Each mouse and emulated-touch profile used 18 combinations
per pace across all three starting choices. Keyboard used eight Home/End
combinations. Each profile added three Low → High → Low cases with 100 ms
injected separately into the ordinary owner, dialog or chooser render.

Rapid runs used calibrated coordinates or direct keyboard input without
waits. Synchronized runs waited before the second edit and before closing.
Both variants used immediate focus navigation, Done or Escape, and a reverse
edit on the original. Both allowed settlement before opening again. Timings
are observations from concurrent headless browser runs, not device latency
estimates.

Without the guard, 13 runs showed disagreement before the reverse edit and
19 failed at settlement. These counts overlap. The guarded variant rejected
384 conflicting attribute writes in 85 rapid sequences, including 19 bound
value writes. No guard was needed in the synchronized runs. These are
attribute counts, not counts of lost edits.

At closing, the chooser's live value was current but its own selected row
still lagged in 56 guarded rapid sequences. The original was ready before
it became interactive. These
checks do not establish that consecutive edits inside one list always see
an updated marker.

In a 320px Firefox keyboard trace, Escape returned focus to the launcher.
Focus then moved back to the original before Shift+Tab. That keystroke
moved past Priority and End went to the preceding control. Preserve the
focus failure separately from selection disagreement. The trace does not
establish which code moved focus.

## Immediate reopening

The additional guarded run removes the wait after the reverse edit and
opens the chooser again immediately. It attempts a fourth edit without
waiting for visibility. This uses the same rapid cases and delayed renders.
It records the first return independently of the second launch.

Only **66 of 212** full immediate-reopen sequences passed.

| Choice in the first modal | Passed | Fourth action during second preparation | Other failures |
| --- | ---: | ---: | ---: |
| Changed | 3/148 | 145 | 0 |
| Unchanged | 63/64 | 0 | 1 |

All 145 actions during second preparation arrived outside the modal, before
the entry hook had a chance to run. Of those, 110 had no injected delay.
The remaining 35 were split across owner (11), dialog (12) and chooser
(12) delays. The single unchanged-choice failure followed the Firefox
focus sequence above and did not reach a second opening. A previous change
strongly predicts the gap in these traces. The timing alone does not
identify which child or promise held preparation open.

In a 320px Chromium mouse sequence without injected delay, the probe went
from Low to Normal, chose High in the modal and returned to Low on the
original. Second preparation started at 108.7 ms. The intended High press
hit the underlying page at 112.9 ms. Child preparation ended at 226.8 ms,
then the entry hook ran at 229.5 ms. The hook saw the correct Low selection.
It was already too late for the press.

## Separate evidence and limits

During separate 320px stationary checks, the probe held the owner update
after the change from Normal to High. All eight Light and forced-color
screenshots and Playwright ARIA snapshots showed High selected. Chromium
also reported High in all four native accessibility-tree samples. Firefox
snapshots are DOM-derived. These samples do not prove first-frame paint
in rapid runs.

All 73 focused tests passed in the select, dialog, tooltip, native surface,
native selection and event batching story suites. They ran against ordinary
code outside the disposable pages. Nx reused five build prerequisites and
flagged the cached CEM-ML and CEM-QL WASM builds as flaky. The updated
classifier reproduced all 892 earlier PS-01 verdicts. All 4,667 earlier
evidence files matched their recorded hashes.

Keep all earlier [lost edits](priority-second-edits.md), stale openings,
[rapid multiple-selection failures](selection-chooser-paired-verification.md),
spacing candidates and the new raw failures open. Neither the dense
originals nor native text selection, supplemental tooltips or theme
dimensions changed. No physical touch or spoken screen reader acceptance
is claimed.

## Follow-up trace

The [child-work trace](priority-child-work.md) identified the retained
chooser's queued or active render as the pending child work. It records
changed choices separately from new requests triggered by host mutations.
The [follow-up focus trace](priority-focus.md) identified a late select
focus call in both browsers. The repair remains open.

## Reproduction

Use built dependencies and a fresh output directory. Run each invocation
even when another reports failed conditions. A failing profile writes its
rows and exits nonzero.

```sh
probe=tools/cem-components/priority-chooser-probe.mjs
out=$(mktemp -d)
for browser in chromium firefox
do
  for width in 320 1280
  do
    for input in fine coarse keyboard
    do
      for mode in boundary guarded guarded-reopen
      do
        node "$probe" "$out/$browser-$width-$input-$mode" "$browser" "$width" "$input" af307087 --ps01="$mode"
      done
    done
  done
  node "$probe" "$out/$browser-views" "$browser" 320 fine af307087 --ps01=boundary-views
done
```

Local evidence under `dist/reports/priority-boundary-01/` separates the
`matrix-*` profiles, `extra-*` immediate reopens and stationary views.
