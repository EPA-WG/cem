# Same-page alternatives for select and time options

Reviewed 2026-12-15 against `987e79f9`. **Of 30 original controls, 27 have
no identified alternative for the same selection.** One select preview has
a working radio presentation. Two time inputs can produce the same form
values through typing. These are candidates for review. All canonical target
findings remain open.

The subsequent [Channel pilot](fieldset-channel-pilot.md) added larger
choices to two fieldset examples. The [Reviewer pilot](reviewer-chooser-pilot.md)
covers Grouped rich choices in the select gallery. The [Priority pilot](priority-chooser-pilot.md)
covers one persistent property-page listbox with an open timing finding.
The other 23 persistent listboxes still lack an identified alternative.
The tables below describe the original pages.

[WCAG 2.2 SC 2.5.8](https://www.w3.org/TR/WCAG22/#target-size-minimum)
requires an alternative to perform the same function on that page and meet
the criterion itself. The [target-size explanation](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html)
also permits a spacing assessment for undersized targets. Here the geometry
check includes associated labels and measures clearance from nearby targets
and undersized-target circles. A positive result is a rectangular measurement,
not a conformance decision. CEM's explicit super-compact boundary retains
its content-sized rows, including with coarse input.

## Which controls own the selections?

Each line below covers 56 browser, width, pointer and theme combinations.
The counts are repeated observations of enabled conflicting options. They
are kept in the [original four scopes](canonical-selection-row-decision.md#evidence-scopes).

| Original page and state | Distinct owners | Observations | Same-page finding |
| --- | ---: | ---: | --- |
| [Select property](../playgrounds/cem-select.html), persistent examples | 2 | 280 | Priority has Low, Normal and High. Channels has Email and Chat. The Person controls affect neither example. |
| [Select gallery](../playgrounds/cem-select-gallery.html), persistent examples | 22 | 2,464 | Two example listboxes and 20 matrix listboxes each have Ada and Grace. No other control writes to those selections. |
| [Select property](../playgrounds/cem-select.html), open Person preview | 1 | 112 | The threshold switch exposes the same Ada Lovelace and Grace Hopper choices as radios. The Value property has different commit behavior. |
| [Select gallery](../playgrounds/cem-select-gallery.html), open Grouped rich choices | 1 | 112 | The Reviewer dropdown has no presentation switch. The adaptive radios operate on Project type. Other Reviewer examples are independent. |
| [Fieldset property](../playgrounds/cem-fieldset.html), open Channel | 1 | 112 | Email and Post select a channel. The Email editor changes the address. |
| [Fieldset gallery](../playgrounds/cem-fieldset-gallery.html), open Native form ownership | 1 | 112 | Other Channel instances belong to separate examples. Reset contact restores the whole form and cannot select Post. |
| [Time property](../playgrounds/cem-timepicker.html), open Meeting time | 1 | 280 | The editable input owns the submitted time. Changing the demo's value property configures the example. |
| [Time gallery](../playgrounds/cem-timepicker-gallery.html), open Native form and reset | 1 | 280 | The editable input belongs to this form. Other timepickers have independent input and reset state. |

The gallery's 20 matrix listboxes come from five authored theme sections,
each with underline and outline examples of single and multiple selection.
Each section is present in every measured page configuration. In the property
popup, No selection had no recorded conflict. Disabled choices are outside the
enabled-row count. The header theme switch, keyboard shortcuts, demo source
views and links to another page do not provide independent pointer selections.

## What the alternatives do

### Person preview

The **Radio threshold** setting **Radios for up to seven choices** changes
the presentation of the existing single-select preview. In 56 profiles,
activating the labels for Grace and Ada updated the same `person` form entry
and Last committed value. Each choice produced one host input/change pair.
The unavailable option remained disabled. Returning to dropdown mode retained
Ada. Eight additional Light profiles exercised the native radio circles.

The two threshold controls and two measured choice radios had no recorded
spacing conflicts with their labels included. The minimum choice clearance
was about 0.20 CSS pixels. This small margin depends on font and layout.
The setting is a demo property that changes presentation. Its discoverability
as an alternate route remains unverified. It cannot switch the separate
persistent listboxes or the gallery. See the
[select modes](select-contract.md).

In all eight Light profiles, editing Value to `grace` and back to `ada`
updated FormData but emitted no select input/change events and left the
committed status unchanged. The property editor cannot stand in for a user
commit.

### Meeting time

The two measured inputs were editable and covered 09:00 through 11:00 at
30-minute intervals. All 112 retained input observations were below the
direct size floor with no recorded spacing conflict. The smallest retained
clearance was about 5.41 CSS pixels.

In 16 Light page profiles, clicking or tapping the input and typing each of
the five times produced the same valid `meeting` entry as choosing that time
from the popup. All 80 paired comparisons reset to 09:30. The probe starts
from 09:00 when testing a change to 09:30. In the initial runs, retyping the
already-current 09:30 produced no native change event, while choosing that
same row emitted input and change. This follows the
[native editing contract](timepicker-contract.md).

The typed path uses a keyboard after pointer focus. It establishes value and
form behavior only. It does not establish a separate pointer-only path to a
specific time or address readonly, custom labels, disabled options or changed
bounds. The toggle opens the original rows.

## Decision boundary

The [single-selection prototype](selection-chooser-prototype.md),
[time form boundary](selection-chooser-form-boundary.md) and
[paired multiple chooser](selection-chooser-paired-verification.md) are on a
separate page. None is deployed to these six pages. Rapid switching still
loses toggles in the multiple chooser even though the latest complete
selection survives. Keep that failure, native-editing failures and keyboard
results separate.

The approved [Channel pilot](fieldset-channel-pilot.md) covers only the
fieldset property example and the gallery's Native form ownership example.
The property example has no enclosing form. The gallery exercises native
submission and reset. The [Reviewer chooser](reviewer-chooser-pilot.md)
adds one separate example with grouped, formatted options. The Priority
pilot retains [immediate opening failures](priority-chooser-pilot.md#evidence).
Further rollout, canonical sizing or shared behavior changes and any
exception claim require separate decisions.

## Evidence and reproduction

The local audit in `dist/reports/selection-row-review-01/retained.json`
maps the four historical scopes to source files, condition keys and target
indices. It checks the select target order, example legends and the gallery's
authored variation order. The fieldset and picker targets match the exact
records cited by the [ownership review](collection-picker-target-ownership-review.md).
All 543 original hashes, including 528 historical failure-report files,
and 2,286 prior chooser evidence hashes matched. These inventories overlap.
Two early radio probes measured before child inputs appeared. Their failures
remain in `pilot` and `lookup-chromium`. The corrected fixture waits for the
named native radio.

The final `final-*` and `hit-*` reports cover Chromium 148.0.7778.96 and
Firefox 150.0.2. All four processes exited successfully. Earlier `routes-*`
and `labels-*` runs are separate. The final checks verify trusted pointer
targets and exercise a change back to 09:30 from a different starting value.

The [browser probe](../../../tools/cem-components/selection-row-alternatives.mjs)
serves the committed page markup with the built local packages. It applies
the existing super-compact test boundary on the gallery content. Run from
the repository root with fresh directories after building the packages.

```sh
out=$(mktemp -d)
for engine in chromium firefox
do
  node tools/cem-components/selection-row-alternatives.mjs "$out/routes-$engine" "$engine"
  node tools/cem-components/selection-row-alternatives.mjs "$out/labels-$engine" "$engine" --labels
done
```

Both modes cover 320 and 1280 CSS pixels, fine and emulated coarse input
in Chromium and Firefox. The label run adds Dark, both contrast themes,
Projector and native light/dark to Light. This review adds no physical-device,
spoken-accessibility, zoom or operating-system text-scale acceptance.
