# Larger Reviewer choices

The [select gallery](../playgrounds/cem-select-gallery.html) now offers
**Larger reviewer choices** in **Grouped rich choices**. Choosing Ada Lovelace
or Grace Hopper commits immediately. Done and Escape both close the dialog,
keep the selection and return focus to the launcher. Former reviewer remains
unavailable in both presentations.

## What changed

The original dropdown and an unnamed single-selection listbox share one
local Reviewer value. The listbox has room for three options and two group
headings. Each select publishes on change. A committed value from one route
updates the other without dispatching another input/change pair. Neither
control participates in a form.

The normal-density boundary applies to the launcher and dialog only. The
original dropdown inherits the page density. The gallery's existing
`demo-full-width` wrapper gives the example the available row width.
Without it the wrapper shrank to the launcher, reducing the original
Chromium popup width from 1,194 to 211.25 CSS pixels at a 1,280px viewport.
The formatted name uses one inline container with a literal leading space
before Lovelace. This keeps the bold first name and surname together in
the option's flex layout and preserves the exact text.

## Shared group-heading color

In the original dropdown, Engineering and Unavailable had the same computed
color as the list surface in Light, Dark, both contrast themes and Native
light. The default group text used an inverse foreground. The
[theme token](../../cem-theme/src/lib/tokens/cem-colors.md) now derives
`--cem-select-group-text` from `--cem-select-popup-text`. Projector and
forced-color overrides remain in place. Select and autocomplete both use
this token. The change is limited to group headings.

## Verification

The [gallery keyboard check](../../../tools/cem-components/reviewer-page-checks.mjs)
tabs from the original dropdown, opens the modal with Enter and uses End to
select the last available reviewer. It checks Escape, reverse Tab and a
keyboard commit back to Ada. It also checks the original dropdown width.
The [browser probe](../../../tools/cem-components/reviewer-chooser-probe.mjs)
exercises the original and larger choices with real browser clicks or
emulated taps. It checks an inert hit on Former reviewer, a hit directly
on bold Ada, host identity, events, focus return and diagnostics.
It measures the two headings on both routes and More and Unavailable in
the autocomplete gallery's [Native option adapter](../playgrounds/cem-autocomplete-gallery.html).
The contrast calculation composites translucent highlights over the
rendered list background.

From the repository root, after building the packages, run the following
with fresh output directories.

```sh
yarn nx run @epa-wg/cem-theme:verify:projector
yarn nx run @epa-wg/cem-components:verify-playgrounds --choices-only
out=$(mktemp -d)
for engine in chromium firefox
do
  for pointer in fine coarse
  do
    for width in 320 1280
    do
      node tools/cem-components/reviewer-chooser-probe.mjs "$out/$engine-$width-$pointer" "$engine" "$width" "$pointer"
    done
    for mode in text forced
    do
      node tools/cem-components/reviewer-chooser-probe.mjs "$out/$engine-$pointer-$mode" "$engine" 320 "$pointer" "$mode"
    done
  done
done
```

## Evidence and limits

On 2026-12-15, Chromium 148.0.7778.96 and Firefox 150.0.2 passed the
Reviewer interaction and group-heading checks in all 68 profiles.

| Scope | Profiles | Lowest heading contrast | Lowest active Reviewer contrast |
| --- | ---: | ---: | ---: |
| Light, Dark, both contrast themes, Projector and Native light/dark at 320 and 1280 CSS pixels | 56 | 12.63:1 | 5.48:1 |
| Forced colors with light and dark requested at 320 CSS pixels | 8 | 21:1 | 4.54:1 |
| Light with text spacing at 320 CSS pixels | 4 | 18.81:1 | 15.09:1 |

Each scope includes mouse and emulated touch in both browsers. The 4.54:1
result is close to the 4.5:1 threshold. The check covers these browser
palettes only. The larger enabled rows measured at least 48 CSS pixels high.
The launch and Done buttons measured at least 40. Their normal-density
zone and guard remained `3rem` and `0.5rem`.

All 112 original open-option widths and heights matched the retained
Reviewer observations within 0.001 CSS pixels. All 112 spacing conflicts
reproduced. The 543 and 2,286 hashes in the overlapping historical evidence
inventories remained unchanged.

The existing gallery keyboard checks passed six Chromium page-zoom
conditions at 200% and 400% and three Firefox text-zoom conditions at
200%, covering all three densities in Light. These exercise the original
dropdown. The source and isolated-package choice gates passed in both
browsers. Chromium repeated that gate with the final width correction.
Both browsers exercised the corrected width on the staged HTML.
The theme suite passed 10 tests and the Projector gate passed 70 checks.

The local evidence directory is `dist/reports/reviewer-chooser-01/`.
The `verified-*` runs serve the staged gallery HTML, excluding unrelated
pending OS text-scale opt-ins. Each run has a separate process record.
Earlier attempts retain the width regression, the initial keyboard check
that ran before the launcher was ready, the local server's missing-file
error and the paint probe's incorrect assumption of opaque highlights.
The corrected keyboard fixture waits for the launcher and select settlement.

## Follow-up

The Firefox forced-color profiles exposed a separate contrast concern in
autocomplete. The active option Two used the system HighlightText and
Highlight colors. White on RGB(51, 153, 255) measured 2.94:1 in emulation.
The group headings use different colors. The subsequent
[autocomplete investigation](autocomplete-forced-contrast.md) reproduced
the pair without CEM and found a separate Chromium visibility failure.
The [compiled repair](autocomplete-forced-contrast.md#compiled-verification)
now covers enabled active and hovered autocomplete options, including rich labels.

The [original review](selection-row-alternatives.md) counted 30 controls.
The two [Channel examples](fieldset-channel-pilot.md) and this Reviewer
example have larger routes. The Person radios and two time inputs remain
candidates. The subsequent [Priority pilot](priority-chooser-pilot.md)
covers one persistent listbox on the select property page. Immediate
opening remains unresolved. The other 23 persistent listboxes lack an
identified alternative. Stop before expanding the pilot or claiming an exception.

All canonical spacing findings remain open, along with the [rapid multiple
selection failures](selection-chooser-paired-verification.md) and prior
native editing findings. These checks exercise settled edits. They provide
no physical touch, spoken-accessibility or OS text-scaling acceptance.
