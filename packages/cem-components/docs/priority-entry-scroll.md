# Revealing the selected Priority row on modal entry

**The fixture revealed the selected row at first focus in 96/96 openings,
compared with 54/96 without a reveal.** The first modal frame gave the
same counts. In all 79 cases where the intended edit reached the chooser
with reveal enabled, the row was fully visible at that key. The remaining
17 edits missed the chooser. A later visible row cannot recover those edits.

## Mechanism and scope

The [fixture](../../../tools/cem-components/priority-entry-scroll.mjs)
arms once immediately before the native modal call. In the first captured
native focus event inside the modal, the list is measurable. The fixture
compares the selected option with the list's client area and adjusts only
the list's vertical offset by the nearest edge difference. This mirrors
the [shared select calculation](../../cem-elements/src/lib/choice-select-capability.ts).
It does not focus an element, handle keys, change the row size or wait
for a frame. The comparison takes the same measurements without writing.

The first focus sample is the document's subsequent `focusin`. The
[existing checks](priority-guarded-entry.md) also inspect the computed
selection outline, live values, active descendant and ARIA-selected row.
A frame after the attempted edit counts as a modal frame only. Of the 96
reveal sequences, 80 had a frame before the edit. These are DOM and layout
observations, not a guarantee about physical display timing.

## Matched keyboard runs

Firefox and Chromium used the page from `c94b378c`, Light at 320 CSS pixels,
super-compact originals and the normal-density chooser. Each cell counts
24 sequences. Both arms retained the guarded boundary, queued pair updates,
native child readiness and the same input timing.

| Processing and setup | Visible at first focus without / with reveal | Key delivered without / with reveal | Whole sequence passed without / with reveal |
| --- | ---: | ---: | ---: |
| Ordinary, rapid | 18 / 24 | 8 / 7 | 6 / 5 |
| Ordinary, settled Normal | 12 / 24 | 24 / 24 | 12 / 24 |
| Shortcut, rapid | 12 / 24 | 24 / 24 | 12 / 24 |
| Shortcut, settled Normal | 12 / 24 | 24 / 24 | 12 / 24 |

Only 12 of the 96 reveal openings needed a write. Each moved the chooser
down 2 CSS pixels to expose High. The position often persisted across
openings. The other 84 left it alone. A separate bottom-start control
scrolled to the end during warm-up. Both browsers started at 4 CSS pixels,
moved up 2 on the first Low opening and retained full visibility across
24/24 entries. Without reveal, only 12/24 were fully visible.

All 192 native child waits and 560 queued pair updates completed. Live and
ARIA selection agreed at entry and the original option nodes survived.
All 33 missed keys followed a Tab during the Normal render. Eight Chromium
edits preceded pair task completion, including two that reached the chooser.
Keep the [scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
and all previous failures open.

The eight separate Light and forced-color controls used the reveal with
a real pending label change. Native opening waited for release. The
updated label, High selection, keyboard editing and Escape return passed.

## Scroll position at and after return

The probe records both axes on the list, original control, page and 17
ancestors. No ancestor or original moved across the reveal operation or
during sampled modal focus, frame or input. All 163 native launcher returns
in the matrix preserved the outside offsets at focus. Hidden dialog
descendants can report zero after close, so the return comparison uses
the original, page and ancestors outside the dialog.

A later check exposed four Firefox page shifts at the return Shift+Tab.
In each, the edit hit Done and the chooser made no scroll write. Three
occurred without reveal and one with it. The initial page offset was
2,031 CSS pixels. The three Home cases reached 261, 102 and 213 pixels,
and the End case reached 6,933 pixels. The original offset was back by
the reverse edit. The trace establishes event order, not the cause.
All four sequences were already failing delivery. Replay added the
later check without changing those raw results.

The separate rapid repeat scored the return Tab directly. Firefox
reproduced the shift once per arm, again on Done with no chooser scroll
write. Across both browsers, the reveal kept the row visible at first
focus in 48/48 repeat entries, compared with 27/48 without it. Both arms
delivered 37/48 edits. A visibility pass cannot resolve a timing failure.

## Next investigation

Compare Home and End on Done in a minimal Firefox native dialog with
the same keys on a focused listbox. Record scroll events from keydown
through Escape, native focus return and the next Tab. Include the case
where the dialog remains open. Keep the original event defaults and stop
before changing input handling, scheduling or shared scroll policy.

## Reproduction

Build the dependencies and use fresh output paths. Collect nonzero exits
independently. The flags below affect only the served fixture.

```sh
out=$(mktemp -d)
probe=tools/cem-components/priority-chooser-probe.mjs
for browser in firefox chromium
do
  for processing in observe skip
  do
    for arm in observe reveal
    do
      for setup in rapid normal bottom
      do
        extra=
        if [ "$setup" = normal ]; then extra=--settle-normal; fi
        if [ "$setup" = bottom ]; then
          [ "$processing" = skip ] || continue
          extra="--settle-normal --start-at-end"
        fi
        node "$probe" "$out/$browser-$processing-$setup-$arm" "$browser" 320 keyboard c94b378c \
          --ps01=guarded-entry --scalar=guard --metadata=skip --processing="$processing" \
          --entry-scroll="$arm" $extra
      done
    done
    node "$probe" "$out/$browser-$processing-views" "$browser" 320 fine c94b378c \
      --ps01=selection-views --scalar=guard --metadata=skip --processing="$processing" --entry-scroll=reveal
  done
done
```

Local reports are under `dist/reports/priority-entry-reveal-01/`. Use
`matrix-*` for the matched 192, `bottom-*` for the other 48 timing
controls, `repeat-*` for 96 rapid repeats and `views-*` for eight stationary
checks. The original 48 `pilot-*` rows predate the separate first-focus,
frame and key visibility scores. They remain outside the matrix. Replay
checked 336 keyboard rows and all eight stationary checks. It preserved
every original whole-sequence verdict. The later return-Tab check and
restriction of edit visibility to delivered keys apply to the new runner.
