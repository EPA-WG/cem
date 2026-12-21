# Initial focus in the Priority chooser

**Focusing the listbox removed the extra focus change and Shift+Tab.
It left the first edit vulnerable while the dialog was still preparing.**
With ordinary processing and rapid input, 13 of 24 direct edits reached
the launcher. All 13 moved the page. Keep the production focus policy and
the [PS-01 scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
in place.

## What changed in the fixture

The [probe](../../../tools/cem-components/priority-task.mjs) uses the
[guarded entry fixture](priority-guarded-entry.md) with [selected-row
reveal](priority-entry-scroll.md). It sets `autofocus` on one retained
control just before native `showModal()`, after child readiness. The
current arm leaves both controls untouched. The fixture adds no focus
call, key interception, scroll lock or wait between the first edit and
Escape. Batching, queued updates, selection, the super-compact original,
normal-density chooser and supplemental tooltips remain unchanged.

| Arm | Modal focus through `cem-open` | Keys after Enter |
| --- | --- | --- |
| Current | Listbox → Done in 96/96 openings | Shift+Tab, then Home or End |
| Done | Done alone in 96/96 openings | Shift+Tab, then Home or End |
| Listbox | Listbox alone in 85/85 openings, 11 attempts never opened | Home or End directly |

Native focus reached the listbox first in the current arm. The existing
[surface focus policy](../../cem-elements/src/lib/surface-references.ts)
honors an eligible autofocus target. Its [fallback](../../cem-elements/src/lib/popup-controller.ts)
prefers a button to a control found only by tabindex. Recording both
`focusin` and `cem-open` exposes the transition that an end-state check
would miss.

## Keyboard results

Each cell gives **edits delivered / whole sequences passed**, out of 24
attempts (12 per browser). The listbox route also removes a keystroke,
so the results compare actual routes with different timing. Counts from
one run cannot establish a reliable speed advantage.

| Normal setup | Chooser processing | Current | Done | Listbox |
| --- | --- | ---: | ---: | ---: |
| Rapid | Ordinary | 19 / 19 | 18 / 17 | 11 / 11 |
| Rapid | Eligible shortcut | 24 / 24 | 24 / 24 | 24 / 23 |
| Settled | Ordinary | 24 / 24 | 24 / 24 | 24 / 24 |
| Settled | Eligible shortcut | 24 / 24 | 24 / 24 | 24 / 23 |

The original starts on Normal. Home or End selects Low or High, Tab and
Enter activate the launcher, and the chooser receives the **same** key
when delivery succeeds. Escape is followed by the existing page settlement,
Shift+Tab and the opposite key on the original. Only the settled setup
drains pair and child work before the first key. The [processing shortcut](priority-processing.md)
skips only eligible redundant work. Both arms retain the native wait.

All 24 misses involved a pending Normal render with ordinary processing.

- **Current and Done** — Shift+Tab escaped to the original on five current
  and four Done attempts. Home or End and Escape reached the background.
  All nine dialogs opened late and remained open until recorded cleanup.
  Two more Firefox edits landed on Done. The page shifted between native
  focus return and reverse Tab, as in the [native control](priority-native-scroll.md).
- **Listbox** — Seven Firefox and six Chromium edits reached the launcher
  before readiness. In 11 attempts Escape also reached the launcher and
  no modal opening followed. Two opened before Escape, with the page
  already displaced at return. The probe records unopened attempts as
  failures even when the original accepts the reverse key.

The 264 delivered edits had current selection. All 277 openings agreed
on the live value, index, selected values, active descendant, ARIA state
and visible outlined row at first focus. No sampled pre-edit modal frame
was stale. Every sequence retained the rows, completed its child wait
and converged on the final selection without diagnostics. These outcomes
do not erase delivery, scroll or return failures.

Three delivered Chromium Home presses and their subsequent Escape and
close boundary preceded even the start of the queued pair task. One used
rapid Done with ordinary processing. Two used direct listbox focus with
the shortcut, one per setup. That leaves **261/288 whole sequences passing**.
A same-choice edit cannot establish whether a rapid change would survive.

## Separate selection and readiness controls

All 24 completed browser, focus, processing and color combinations passed
the [synchronized checks](../../../tools/cem-components/priority-selection-only.mjs).
Each exercised an actual Low-to-High edit and a separate held label update.
The launcher stayed busy during the hold, the chooser opened after release
with the updated label, and the selected High option appeared in the
accessibility snapshot. These checks include Light and forced colors.
Spoken output and physical devices remain separate.

## Next experiment

Keep the same-choice failures. In a separate fixture run, change the
second choice without pausing after activation. Compare Low ↔ High and
returns to Normal on both keyboard routes. Record the actual target,
owner publications, selection at close and the final value on both lists.
Distinguish a key that never reached the chooser from an accepted change
later overwritten. Stop before changing focus policy, scheduling, native
defaults or input handling.

## Reproduction and evidence

Run from the repository root with the existing playground build. Use
Firefox 150.0.2 and Chromium 148.0.7778.96 at 320 × 900 CSS pixels with
reduced motion. The keyboard profiles use Light. Choose a fresh output
directory per command and capture exit codes separately.

```sh
out=$(mktemp -d)
engine=firefox                     # also chromium
processing=observe                 # also skip
focus=listbox                      # also current and done
set -- --scalar=guard --metadata=skip --processing="$processing" \
  --entry-scroll=reveal --initial-focus="$focus"
node tools/cem-components/priority-chooser-probe.mjs "$out/rapid" "$engine" 320 keyboard e5e2ea5a --ps01=guarded-entry "$@"
node tools/cem-components/priority-chooser-probe.mjs "$out/settled" "$engine" 320 keyboard e5e2ea5a --ps01=guarded-entry "$@" --settle-normal
node tools/cem-components/priority-chooser-probe.mjs "$out/views" "$engine" 320 fine e5e2ea5a --ps01=selection-views "$@"
```

Local evidence is under `dist/reports/priority-initial-focus-01/`. Eight
of 24 complete keyboard profiles exited 1. The two original rapid ordinary
listbox profiles stopped on missing opening evidence after two Chromium
and three Firefox rows. Their raw traces remain separate. The tables use
`complete-*` for those profiles and `matrix-*` elsewhere. One Chromium
ordinary Done control timed out loading its second page. Its Light result
and error remain in `views-*`, with both completed controls in `views2-*`.
Replay checked the 288 keyboard rows and 24 control pairs separately
from 528 earlier keyboard rows and eight earlier control pairs.
