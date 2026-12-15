# Larger Channel choices on the fieldset pages

On the [property page](../playgrounds/cem-fieldset.html) and in
[Native form ownership](../playgrounds/cem-fieldset-gallery.html), users
can choose Email or Post from the original Channel dropdown or open
**Larger channel choices**. Selecting an option commits it immediately.
Done and Escape both close the dialog and return focus to its trigger.
Escape keeps the last choice.

Only the launcher and dialog use an explicit normal-density boundary. They
inherit CEM's `3rem` coupling zone and `0.5rem` guard. The original controls
inherit the page density. This demo uses existing declarations and changes
no canonical sizing, native selection behavior or supplemental tooltips.

## One value and one form entry

The original select owns the name `channel`. Its unnamed peer displays
both choices in a two-row listbox. Each route publishes the committed value
on change. The other route receives that value without a second user event.
Both lists specify Email as the default option.

The property page stores Channel in a local slice and has no form. The
gallery uses a local `channel` attribute so the native form can keep its
form-state slice. The reset binding belongs directly to the form, where
the existing reset guard checks cancellation before restoring Email.
The address editor remains under native editing and undo control.

## Verification

The [browser probe](../../../tools/cem-components/fieldset-channel-probe.mjs)
runs inside an explicit super-compact content boundary. It exercises each
route after the preceding render settles. The launcher, Email, Post and
Done each meet the 24 by 24 CSS pixel size check. The original rows keep
their zero coupling zone and recorded spacing conflicts.

- The property checks disable the group, verify that the editor, dropdown
  and launcher are disabled, then re-enable it and check the selection.
- The gallery checks the actual GET request for exactly one email and one
  channel. The local server replies with 204 so the same form can exercise
  canceled and completed reset. Canceling retains the edited address and
  Post. Completing reset restores the initial address and Email in both lists.
- Both pages keep the same editor and selects, preserve a four-character
  selection across chooser edits and allow native undo. Each choice emits
  one input/change pair from the edited control. The dialog opens modally
  with focus inside. Both dismissal paths restore focus.
- The [packaged fieldset checks](../../../tools/cem-components/fieldset-page-checks.mjs)
  also select Post with End and dismiss with Escape. They exercise the
  source pages and isolated package archives.

### Reproduction

Build the packages first and run from the repository root with the original
page revision `dd0970ba` available locally.

```sh
yarn nx run @epa-wg/cem-components:verify-playgrounds --fieldset-only
out=$(mktemp -d)
for engine in chromium firefox
do
  node tools/cem-components/fieldset-channel-probe.mjs "$out/matrix-$engine" "$engine" matrix
  node tools/cem-components/fieldset-channel-probe.mjs "$out/text-$engine" "$engine" text
done
```

For shorter processes, split the matrix by `--width=320` or `--width=1280`
and `--pointer=fine` or `--pointer=coarse`. Use a fresh output directory for
each combination. Each combination still runs both pages and all seven
theme and color-scheme profiles.

### Evidence and limits

Local reports from 2026-12-15 are in `dist/reports/fieldset-channel-01/`.
The matrix uses Chromium 148.0.7778.96 and Firefox 150.0.2, two pages,
320 and 1280 CSS pixels, mouse and emulated coarse touch, Light, Dark,
both contrast themes, Projector and Native with light and dark schemes.
All 112 matrix conditions passed, including 56 gallery submissions.
The eight additional Light text-spacing cases at 320 CSS pixels passed
with no document overflow or measured text clipping in open or closed
layouts. They include another four gallery submissions.

The first Firefox matrix stopped after 55 conditions with shell status
143 and no recorded child exit. Its partial results remain in
`matrix-firefox`. The final count uses only `matrix-chromium` and four
`split-firefox-*` runs. Each Firefox run exited successfully with 14
conditions. Together the five runs cover each historical profile once.

The probe compares the original Email input, dropdown and Save button
against the pre-pilot pages in Light at each tested width and pointer profile.
The size tolerance is 0.001 CSS pixels for fractional layout coordinates.
The [retained evidence](selection-row-alternatives.md#evidence-and-reproduction)
provides a separate comparison for the original open options across themes.
All 224 dense option widths and heights matched within that tolerance.
All 224 original spacing conflicts reproduced. The larger listbox rows
measured at least 48 CSS pixels high and both dialog buttons at least 40.

The working pages included a pending OS text-scale meta tag. Separate Light
checks in both browsers used the exact staged pages without that tag at
320 CSS pixels with mouse input. All four passed. The original fieldset
zoom probes passed 12 Chromium page-zoom conditions at 200% and 400% and six
Firefox text-zoom conditions at 200%, across three densities in Light.
These checks exercise the existing fieldset interactions. The first Firefox
run wrote six measurements but its shell returned 143 without a recorded
child exit. The isolated repeat in `zoom-ff-02` exited successfully. The
cause of the first exit remains unknown.

The first gallery experiments encountered a form-state collision and a
wrapper reset that applied even after cancellation. Those logs, the initial
strict Firefox geometry comparison and the raw reset failure remain separate
from the corrected runs. The two historical evidence inventories still match
all 543 and 2,286 recorded hashes respectively. Their scopes overlap.

## Decision boundary

Two of the 30 original controls now have the pilot. The Person radio
presentation and two editable time inputs remain candidates. The 24
persistent listboxes and the gallery's grouped Reviewer dropdown still
lack an identified alternative. All canonical findings remain open.
This pilot establishes neither a WCAG exception nor physical-device,
spoken-accessibility, rapid cross-route or OS text-scaling acceptance.
The [56 rapid lost-toggle findings](selection-chooser-paired-verification.md)
and prior native editing failures remain open.

The next bounded candidate is **Grouped rich choices** in the
[select gallery](../playgrounds/cem-select-gallery.html). A separate decision
is needed before adding a larger Reviewer chooser. Preserve the original
dropdown, the formatted Ada label, group labels and the disabled Former
reviewer option. Include forced colors and keyboard and pointer checks.
