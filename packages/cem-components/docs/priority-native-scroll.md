# Priority page scrolling with a native dialog

**Home and End on Done reproduced the page shift without CEM in both
Firefox and Chromium.** With the native listbox focused, the same keys
selected Low or High and the page stayed still. Escape alone never moved
the page. The result explains how a missed chooser edit can produce a
later page shift even when the launcher receives focus at its old offset.

## What the controls isolate

The [standalone probe](../../../tools/cem-components/priority-native-scroll.mjs)
uses a tall page with an original native listbox, a button with
`command="show-modal"`, a `dialog`, a second three-row `select` and a
Done button with `autofocus`. There is no CEM runtime, selection binding,
row reveal or application stylesheet. Only the initial calibration
positions the page. The browser performs all subsequent focus changes,
selection, dialog activation, dismissal and scrolling.

Each row uses a fresh page. Trusted Enter opens the modal. For the listbox
control, Shift+Tab moves from Done to the listbox before Home or End.
Passive listeners record the actual key targets, native activation,
selection, cancellation, focus, scroll and scrollend events. Animation
frame samples record the page and internal offsets even when no scroll
event fires. The diagnostic retains a page move as a failed stability
check. This is not a browser conformance judgment.

| Input inside the dialog | Firefox page moves | Chromium page moves |
| --- | ---: | ---: |
| Home or End on Done | 24/24 | 24/24 |
| Home or End on the native listbox | 0/24 | 0/24 |
| Escape without Home or End, both focus targets | 0/6 | 0/6 |

Both engines preserved the original selection. All 48 listbox edits
selected the expected option. All 108 Escape dismissals returned focus
to the launcher, and reverse Tab then reached the original listbox.
Neither the modal nor its inner listbox scrolled. The only failed
assertion was page stability on the 48 Done edits.

## When the page moves

Each schedule has six Done edits per engine, split equally between Home
and End. With immediate Escape, all 36 launcher returns across both
engines still had their initial page offset. The first changed offset
came later. With the dialog left open, all 12 pages reached the requested
edge before Escape. Escape and focus restoration are therefore unnecessary
for this movement.

| Schedule after the edit | Firefox | Chromium |
| --- | --- | --- |
| Escape, two frames, reverse Tab | First page scroll after Tab in 5/6 and before Tab in 1/6 | First page scroll before Tab in 6/6 |
| Escape, eight frames, reverse Tab | 6/6 partway to the edge at Tab | 6/6 partway to the edge at Tab |
| Keep open for 700 ms, then Escape | 6/6 reached the edge while modal | 6/6 reached the edge while modal |
| Escape, observe 700 ms, then reverse Tab | 6/6 reached the edge before Tab | 6/6 reached the edge before Tab |

Firefox recorded the first page scroll event 23–44 ms after the key
and Chromium about 27–30 ms after it. The intervals describe the runs.
The observation windows are test controls, not proposed application waits.

In the [six earlier Firefox traces](priority-entry-scroll.md#scroll-position-at-and-after-return),
Home or End reached Done, no chooser scroll was written, launcher focus
returned after 15–30 ms and reverse Tab arrived after 133–159 ms. The
page had moved by then. The native eight-frame control reproduced that
ordering in all six Firefox cases, with Tab after 126–128 ms. The older
traces sampled offsets at events and did not record the first page scroll
event. This comparison supports a native explanation without assigning
unobserved timing to those failures.

## Decision boundary

The [CEM dialog](../src/components/cem-dialog/cem-dialog.xhtml) already
uses overscroll containment. The minimal fixture does not measure that
CSS or explain why Shift+Tab missed the chooser in the first place.
Keep the earlier delivery failures and [scheduling stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
open.

The next proposed experiment would compare initial focus on Done against
initial focus on the Priority listbox in a disposable chooser. Send the
first edit directly to a focused listbox and retain the existing Shift+Tab
route as a separate control. Check actual key targets, selection agreement,
page position, Escape and return. This requires a decision about testing
a different focus path. No focus policy, scroll lock or key cancellation
has been adopted.

## Reproduction and retained evidence

Run the standalone Playwright diagnostic from the repository root. It
needs no development server or CEM build. Each output directory must be
fresh. Collect both exit statuses independently.

```sh
out=$(mktemp -d)
for engine in firefox chromium
do
  node tools/cem-components/priority-native-scroll.mjs "$out/$engine" "$engine" 3
  echo "$engine $?"
done
```

The matrix used Firefox 150.0.2 and Chromium 148.0.7778.96 at 320 × 900
CSS pixels with reduced motion, matching the earlier browser profiles.
Both matrix processes exited 1 after saving their 54 rows. The generated
HTML and raw event traces are in `dist/reports/priority-native-scroll-01/matrix-*/`.
The 28 preliminary `pilot-*` rows omitted the eight-frame schedule and
remain separate. Replay checked both batches and the six older sequences.
