# Slider gallery page inset pilot

**The smaller page inset introduced no new findings in 567 comparisons.**
The audit stays red. Both layouts recorded the same compact touch issue
in 84 conditions, and two original header samples caught an empty theme
trigger during startup. This pilot leaves the gallery and theme unchanged.

## What changed in the fixture

The [browser probe](../../../tools/cem-components/slider-gallery-insets.mjs)
loads the [original gallery](../playgrounds/cem-slider-gallery.html)
without the [action samples](action-d6-comparison.md#narrow-demo-insets).
It compares the existing 1.5rem page padding with
`padding-inline: var(--cem-dim-x-small)` (0.5rem), then restores the
original width. The 1rem demo slot padding, borders, block padding, control
rules and native behavior stay in place. The override is injected after
load. No production breakpoint or startup stability claim follows from it.

At 320px with doubled root text the original form is 158px wide. The pilot
leaves 222px, gaining 32px on each side. At a 16px root the gain is 32px
in total. Native page zoom in Chromium leaves 312.5px for the page inside
a 320px viewport, which gives form widths of 230.5px and 262.5px.

| Check per layout | Original | 0.5rem |
| --- | ---: | ---: |
| Geometry observations | 567 | 567 |
| Link fragments hit at their centers | 3,885 | 3,780 |
| Trusted link activations | 306 | 306 |
| Focus and viewport checks | 648 | 648 |
| Theme menu openings and Escape returns | 27 | 27 |
| Price edit, reset and layout return sequences | 81 | 81 |
| Compact touch minimum failures | 84 | 84 |
| Zero-width theme trigger on first measurement | 2 | 0 |

The title was shorter in 189 pairs and never taller. In Firefox with
doubled text at 320px it fell from 820px to 656px. Some words still split.
All six links retained their destinations. Wider lines changed the number
of fragments. The probe checks each fragment after scrolling it into view.
It records the trusted click and cancels navigation to keep the same page
and avoid external requests. Destination loading is outside this test.

The interactive checks cover the native checkbox, both range inputs and
Reset. They take prices from 25/75 to 100/100, use Shift+Tab and Space
to separate tracks, edit to 95/95 and reset to 25/75. Form entries, input
identity and the split layout survive reset. Clicking or tapping the label
returns to a shared track, with Space used under native zoom. The nearest
measured gaps from the shared input envelope to the label and Reset were
31.19px and 8px respectively in both layouts. Control heights were unchanged.
Earlier [shared-track drag failures](slider-adjacency.md), physical touch,
pen, installed packages and assistive technology remain separate.

## Why the audit stays open

The page host explicitly requests super-compact density.
Its direct content starts at normal density. To test compact examples,
the probe replaces that normal setting with compact. The
[compact rule](../../cem-theme/src/lib/css-generators/cem-coupling.html)
applies only to precise input. On touch the missing normal
boundary lets the page's zero minimum reach the price form. The
[documented compact touch minimum](../../cem-theme/src/lib/tokens/cem-coupling.md#60-explicit-desktop-density-policy)
is 3rem. The unmodified normal example and explicitly super-compact
profiles passed. This finding concerns the nested compact test profile.

A separate 320px emulated-touch control kept the content compact and changed
only the host density from super-compact to normal and back. At both insets
Reset measured 15 → 48 → 15px in Chromium and 17 → 48 → 17px in Firefox.
The computed zone followed 0px → 3rem → 0px. The original failures remain
recorded against the direct-content configuration.

Chromium's first 320px default-text sample recorded a zero-width theme
trigger on the original page with both mouse and emulated touch. Separate
Light repeats after the trigger button became visible measured 13.97px
with either inset. The original measurement comes first, so the later
candidate cannot establish a startup fix.

## Density on the price demo

**Keep the gallery content at normal density for this fixture.** With
`--demo-density`, the probe sets the requested density on the existing
demo slot inside “Native form and reset”. It leaves the super-compact
page host and the normal content boundary intact, then removes the
temporary attribute after each batch. No shared CSS or markup changed.

Both insets passed all 567 density checks each. The probe records the
actual pointer media queries, header and content minima and the computed
zone and guard on the checkbox label, both ranges and Reset. The report
also checks the measured target dimensions, including split-track inputs
when exercised.

| Price profile | Cases per inset | Minimum zone | Guard |
| --- | ---: | ---: | ---: |
| Normal | 189 | 3rem | 0.5rem |
| Compact, precise input | 105 | 1.5rem | 0.5rem |
| Compact, emulated touch | 84 | 3rem | 0.5rem |
| Explicit super-compact | 189 | 0px | 0px |

In all 84 compact touch profiles per inset, the original 0px minimum
became 3rem. Reset and both range envelopes measured 48px high at a
16px root and 96px at a 32px root. The clickable label met or exceeded
the same minimum. For the other 483 profiles per inset, label and
control dimensions matched the previous run within 0.01px. The header
kept its zero zone and guard throughout. The Light interaction checks
again passed all 81 price sequences, 648 focus observations and 306
link activations per inset.

The headless collector and combined report exited 1 for one separate
startup observation. In Chromium with a mouse at 320px, the first
original header again showed a zero-width theme trigger. Light repeats
after waiting for the trigger button measured 13.97px with both insets
and both pointer configurations. The three native zoom runs exited 0.
The [startup trace](slider-trigger-startup.md) follows first paint,
button creation and keyboard reachability. This trial does not establish
a gallery-wide padding policy.

## Coverage and reproduction

The 504 headless pairs cross Chromium and Firefox, mouse and emulated
touch, 320px and 390px, default text, text spacing and a doubled root,
seven content color profiles and three densities. The 63 headed pairs
use 200% native page zoom in both browsers and 200% Firefox text zoom
in a 320px frame. The header keeps its original density and theme. The
Light profile exercises price controls at all densities and header and
link activation at normal content density. The remaining profiles check
geometry, hit testing, computed sizing and initial form state.

Use built playground dependencies, the [native zoom prerequisites](native-zoom-evaluation.md#reproduction)
and fresh directories. Keep each command's exit status. Run the report
even when the headless collector exits 1 with findings.

```sh
base=dist/reports/slider-inset
node tools/cem-components/slider-gallery-insets.mjs "$base-04"
for mode in chromium-page firefox-page firefox-text; do
  node tools/cem-components/native-zoom-probes.mjs "$base-$mode-03" "$mode" cem-slider-gallery --slider-insets
done
node tools/cem-components/slider-gallery-insets-report.mjs "$base-04" \
  "$base-chromium-page-03" "$base-firefox-page-03" "$base-firefox-text-03"
```

The [report](../../../tools/cem-components/slider-gallery-insets-report.mjs)
checks completeness, pairs the results and exits 1 with the raw findings.
Local evidence uses `slider-inset-03`, the three `slider-inset-<mode>-02`
runs and `slider-inset-control-02`. The latter retains the compact findings
separately from the ready-header repeats. The initial control script failed
to parse. Its process record is retained. The first headless run left the
original padding active. The second headless and first native runs applied
density to an icon's nested content part. The corrected probe requires
the gallery's direct content to contain the form and checks the minimum
on Reset. The rejected runs, screenshots, and original and corrected
reports are retained locally with the process logs.

To reproduce the nested trial use a fresh base and append `--demo-density`
to both collectors and the report. The report rejects mixed density
configurations. Evidence uses `slider-demo-density-01`, the three
`slider-demo-density-<mode>-01` directories and their process logs.
`slider-demo-density-samples-01` holds the paired comparison, separate
ready-state samples and final `audit.json`. The earlier direct-content
report still reproduces byte for byte. The working copy of the gallery
already included the text-scale meta tag during both runs.
