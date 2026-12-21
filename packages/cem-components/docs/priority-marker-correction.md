# Correcting outstanding Priority entry markers

**The chooser's live value, selection markers and active descendant agreed
at settlement in all 144 rapid trials.** On reused pages both lists ended
correct in 93/96 trials, compared with 58/96 in the earlier
[uncorrected marker trace](priority-retained-markers.md). The original stayed
stale in three reused trials and one fresh trial. Queued requests temporarily
reversed newer chooser edits. This is a disposable experiment and leaves
the [scheduling decision](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
open.

## Intervention

The [fixture](../../../tools/cem-components/priority-marker-correction.mjs)
records the entry revision and the chooser snapshot for the render token.
After the real publication returns, the fixture can reverse the five
attribute changes made at entry only when all of the following hold.

- Publication succeeded against the expected previous plan. Its token is
  still current. The worker supplied no marker or structural operations,
  and the observer saw no intervening marker writes or prior correction.
- The same owner, chooser, listbox and three retained option nodes remain.
  The owner captured exactly one newer chooser revision. The snapshot,
  owner, live value, selected index and selected values agree.
- All seven marker attributes still match the recorded entry state.
  Their original values describe the newly published endpoint.

The correction restores only `aria-selected`, `data-active` and
`aria-activedescendant`. It does not use a value setter, send events,
change focus, scroll, flush the queue or update the dense control.
The [audit](../../../tools/cem-components/priority-marker-report.mjs)
retains the worker operations and browser mutations separately from
the five fixture writes. It checks the capture, snapshot, render token,
publication, reversal of each recorded write and resulting markers.

## Results

Chromium 148.0.7778.96 and Firefox 150.0.2 used Light with reduced
motion, a 900px viewport height, the super-compact original and the
normal-density chooser. Reused documents cover 320 and 1280 CSS pixels
wide. Fresh documents reload before each 320px trial. Every profile
balances Low and High changes with intentional repeats.

| Rapid route | Reused | Fresh |
| --- | ---: | ---: |
| Changed endpoints | 48 | 24 |
| Corrected after no request write | 37 | 15 |
| Corrected after request write without dense publication | 5 | 4 |
| Intervening dense publication without late conflict | 2 | 1 |
| Conflicting late replay | 4 | 4 |
| Intentional repeats | 48 | 24 |
| Both lists correct at settlement | 93/96 | 47/48 |

All 72 changes published exactly once. All 72 repeats stayed silent.
The fixture corrected 61 changes, each with five writes after Escape
keydown. It made no correction for a repeat or after an intervening
dense publication. The [previous fresh comparison](priority-retained-markers.md)
ended with both lists aligned in 25/48 trials. These are separate
timing observations with identical example markup.

The main route keeps Escape immediately after the selection key. No
settlement wait intervenes between editing the dense list and activating
the launcher. The probe checks native visibility and listbox focus before
selecting. The rapid results establish the chooser's settled state after
dismissal. They do not establish when an open user would see the change.

### Separate open-dialog control

At 320px the control waits after the selection key for page and ordered
settlement, samples the still-open modal, then sends Escape. All 48
samples retained listbox focus and the requested chooser selection.
Thirteen corrections ran before Escape. The control also saw ten late
reversals, one intervening dense publication without a conflict, and
24 silent repeats. One original remained stale. Keep these results
separate from immediate dismissal.

### Remaining failures

- All eight conflicting rapid reads temporarily reverted the chooser's
  live value and later recovered. No marker correction ran on these routes.
- In all four rapid cases with a stale original, its last value attribute
  already matched the eventual owner choice before the dense edit.
  No later value write reached the original. Its live value stayed on the
  dense edit even though the owner and chooser agreed.
- High still clipped by 2 CSS pixels at the selection key in 47 reused
  and 24 fresh trials. This fixture makes no scrolling or size changes.

The [guard checks](../../../tools/cem-components/priority-marker-correction-check.mjs)
use real browser nodes with controlled publication metadata. Each browser
rejected 15 ineligible calls without mutations and allowed one five-write
correction. Controls include a failed publication, wrong render token,
newer revision, intervening writes, replacement row, changed marker and
a second attempt after correction.

## Reproduction

Use built dependencies and Playwright browsers. Preserve the logs and
strict statuses. To compare the rapid route without the correction, use
a fresh output directory, omit `--correct-markers` and skip `open-320`.

```sh
node tools/cem-components/priority-marker-correction-check.mjs
out=$(mktemp -d)
for engine in chromium firefox; do
  for mode in reuse-320 reuse-1280 fresh-320 open-320; do
    set --
    case "$mode" in
      fresh-*) set -- --fresh-reopen ;;
      open-*) set -- --inspect-open ;;
    esac
    path="$out/$mode-$engine"
    status=0
    node tools/cem-components/priority-chooser-probe.mjs "$path" \
      "$engine" "${mode#*-}" keyboard fbb190d2 --ps01=open-chooser-page \
      --candidate=dense-replay --dense-return=single --immediate-reopen \
      --reconcile-entry --trace-writes --trace-markers --correct-markers \
      "$@" > "$path.log" 2>&1 || status=$?
    echo "$status" > "$path.status"
  done
done
node tools/cem-components/priority-immediate-reopen-report.mjs \
  --entry-audit "$out"/*/immediate-reopen.json
node tools/cem-components/priority-native-reopen-report.mjs \
  "$out"/*/immediate-reopen.json
```

Local evidence under `dist/reports/priority-marker-correction-01/`
retains 144 rapid trials, 48 open-dialog controls and 48 separate pilot
trials. All ten profiles saved 24 complete routes and exited 1 on strict
checks including the stale closed sample before reconciliation. No
retained nodes were lost or runtime diagnostics recorded. All earlier
raw failures remain open.

## Next step

Test a fixture-only request on the dense original for published chooser
changes. Verify the unchanged-attribute case against this baseline,
including original edits made before an older request arrives. Keep
existing chooser replay, live rollback evidence, native readiness,
queued rendering and the marker correction separate. Stop before any
shared change or decision on request precedence.
