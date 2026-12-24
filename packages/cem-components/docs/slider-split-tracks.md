# Two native slider tracks in the gallery fixture

**Both thumbs were independently reachable at equality.** From 100/100,
all 84 leftward mouse drags on the upper track moved the start value.
The [shared track](slider-adjacency.md) routed all 84 to the end and
left the range closed. The production slider still uses one track.

The comparison covered 168 matching profiles of the gallery's native
price form in Chromium 148.0.7778.96 and Firefox 150.0.2. It used the
same two widths, seven theme and system scheme combinations, three
densities, mouse and emulated touch as the original matrix. The gallery
already included the working tree's text-scale opt-in.

## Input results

| Probe | Shared track | Two tracks |
| --- | --- | --- |
| 45/50 at 320px, press at the start center | 56 of 84 presses reached end | 84 reached start. One Firefox mouse trace lacked release and commit |
| 50/50, drag start left | 84 of 84 drags reached end and stayed at 50/50 | All 84 moved start left |
| 100/100, drag start left | 84 of 84 drags reached end and stayed at 100/100 | All 84 moved start left |
| Equal values at minimum, midpoint and maximum, emulated taps | 252 shared taps reached end | 504 individually aimed taps reached the intended thumb without changing values |
| Tab or reverse Tab and one outward arrow step | 1,344 passed | 1,344 passed with the intended input matching `:focus-visible` |

Of the **224 prior failures**, 223 had complete successful observations.
The remaining start drag at 45/50 in Firefox Dark, normal density, 320px
reached start and changed the correct value. Its immediate snapshot lacked
`pointerup` and `change`. The repeated checks below remain separate.

- **714 mouse drags** yielded 706 complete successful traces, five
  with the intended press and value change but no captured release or
  commit, and three without any captured events. The three empty traces
  were end at 50/50, end at 45/50 and start at 25/75. All eight incomplete
  traces were in Firefox. No captured press reached the wrong input.
- **882 emulated taps** reached the intended input. The extra 252 attempts
  come from tapping each equal-value thumb separately. At 320px, 28 taps
  on the original off-center start sample moved start from 45 to 35, as
  on the shared track. A successful hit does not imply an unchanged value.
- **336 crossing attempts** used End on start and Home on end at 50/50.
  Both inputs remained at 50 through native input events and serialization.
  Chromium also emitted change. Firefox emitted input alone. All 168 final
  form resets restored 25/75. The same inputs, names and form owners remained
  attached.

The separate Firefox check repeated each incomplete case ten times. All
80 immediate snapshots already captured the intended press, release and
commit. Later observations matched. This does not explain the earlier
gaps. The full audit still exits 1. Keep the two original shared-track
incomplete traces and the earlier [raw failures](slider-adjacency.md)
intact. Physical touch and pen dragging each need separate verification.

## Presentation and cost

The [fixture CSS](../../../tools/cem-components/fixtures/slider-split-tracks.css)
is injected only with `--split`. It moves the existing minimum input
above the maximum input. The upper rail copies the lower rail's paint,
ticks and active interval. Both show the same selected range. The visible
English price labels are specific to this example. The two existing native
accessible names stay in place. There are no extra inputs, pointer handlers
that redirect input, or synthetic edits.

| Profile | Thumb extent on both layouts | Shared host height | Two-track host height |
| --- | ---: | ---: | ---: |
| Normal, or compact with coarse pointer | 48px | 48px | 162.4px |
| Compact with mouse | 24px | 24px | 102.4px |
| Super-compact, either profile | 20px | 20px | 94.4px |

These measured CSS pixel heights include the fixture's two label rows
and CEM theme gaps. Shared height is the host rectangle only. Its
floating labels can extend outside that rectangle. The host measurements
come from disabling and enabling the fixture sheet in the same profile.
Input widths remained 238px and 1,198px at 320px and 1280px. All 840
states had separate, centered rails, non-overlapping labels and independent
center hits. The horizontal thumb positions and sizes matched the saved
original geometry. Six narrow Light screenshots were inspected.

**Decision needed.** I recommend designing an opt-in two-track layout
for paired ranges. The extra height matters in dense forms. Keep the
[one-track contract](slider-contract.md#owner-and-author-vocabulary) and
its pointer finding open pending a decision. A design needs author-owned
visible labels, a decision on how each track shows the selected interval,
and coverage of RTL, non-discrete controls, high contrast and enlarged text.
No production implementation or target-size exception is approved.

## Reproduction

Use the built gallery dependencies and fresh output directories. The
second argument to the report is the retained shared-track directory with
its original audit. The report checks matching profiles, geometry, trusted
events, keyboard actions and form values. Inspect the output even on exit 1.

```sh
base=dist/reports/slider-adjacency-01
d=dist/reports/slider-split-02
node tools/cem-components/slider-adjacency.mjs "$d" --split
node tools/cem-components/slider-adjacency-report.mjs "$d" "$base" > "$d/audit.json"
```

For an audit with incomplete Firefox mouse observations, run the focused
check separately. It records the immediate snapshot before waiting for
release and commit. The normal matrix does not wait for either event.

```sh
node tools/cem-components/slider-adjacency.mjs dist/reports/slider-split-release-02 --split --release-check "$d"
```

Local `dist/reports/slider-split-01` holds 168 profiles, the audit and
six screenshots. `dist/reports/slider-split-release-01` holds 80 focused
records. SHA-256 checks covered all 255 files plus 213 prior records.
The shared-track report reproduced byte for byte. Eleven altered records
were rejected, covering coordinates, hit ownership, label and rail
alignment, input size and name, focus, reset, crossing and missing trials.
