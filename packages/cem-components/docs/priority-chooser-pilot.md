# Larger Priority choices

The [select property page](../playgrounds/cem-select.html#examples) now has a
**Larger priority choices** button after the original **Priority** listbox.
Both lists start at Normal and offer Low, Normal and High. Changes commit
immediately. Done and Escape keep the choice and return focus to the launcher.

**Immediate opening remains unresolved.** When a change and the next
opening followed each other without waiting, the chooser still marked the
previous option at the first animation-frame callback in 24 of 24 openings.
It subsequently showed the requested option in all 24. These are DOM
observations before paint. The [second-edit tests](priority-second-edits.md)
subsequently confirmed that a rapid return to the starting option can be lost.

## Scope

The original four-row outline listbox inherits the page density. The
launcher and three-row listbox in the modal use the existing nested
`data-cem-density="normal"` reset. The demo grid uses `--cem-gap-group`.
Both controls are outside forms. A local CEM-ML slice receives the
original list's change or a change from the dialog and supplies the
same value to each list. No shared behavior, sizing, selection handling
or tooltips changed.

## Evidence

The [keyboard check](../../../tools/cem-components/priority-page-checks.mjs)
runs in the source and isolated-package choice gates. It checks Tab from
the original to the launcher, Enter and Space activation, modal focus,
End, Escape, reverse Tab, Home, reopening, Done and ArrowDown restoration.
Both browsers passed. The existing select property zoom checks also
passed six Chromium page-zoom conditions and three Firefox text-zoom
conditions in Light across three densities. Those checks exercise
page reflow and the original preview.

The [browser probe](../../../tools/cem-components/priority-chooser-probe.mjs)
compared the staged pilot HTML with `ddcfac39` using the same dependencies.
Chromium 148.0.7778.96 and Firefox 150.0.2 each ran mouse and emulated touch.

| Super-compact page with a normal-density chooser | Settled profiles passed |
| --- | ---: |
| Light, Dark, both contrast themes, Projector and Native light/dark at 320 and 1280 CSS pixels | 56 |
| Forced colors with light and dark requested at 320 CSS pixels | 8 |
| Light with text spacing at 320 CSS pixels | 4 |

All 204 original option widths and heights matched within 0.001 CSS pixels.
The 192 original rows with spacing conflicts retained them. The larger
options measured at least 48 CSS pixels high, and the launcher and Done
at least 40. Their normal-density coupling minimum and guard remained
`3rem` and `0.5rem`. All 272 pointer edits produced one input/change pair
on the source. Both hosts retained identity and agreed on the value and
selected option after rendering. No extra peer events or control diagnostics
were recorded.

The initial Firefox touch run failed at 320 CSS pixels. Both host values
were high while the closed chooser still marked Normal. The completed
matrix records the first sample separately from the rendered result,
without repeating any edit. This difference occurred in 27 of 34 Firefox
profiles and none of 34 Chromium profiles.

The independent `--immediate` check performs consecutive hits on an
original option and the launcher with no intervening settlement. It
records the change, dialog opening and first frame before checking
convergence. All four runs failed the first-frame assertion in Light at
320 CSS pixels, six openings per run. Keep these failures separate from
the [multiple-selection lost toggles](selection-chooser-paired-verification.md).
The [demo-owned alternatives](priority-second-edits.md#demo-owned-alternatives)
did not preserve rapid edits and both controls. Canonical target findings,
physical input and spoken accessibility remain open. No target-size exception is claimed.

## Reproduction

Use fresh output directories. The final loop is a separate failing
diagnostic. Run it without shell fail-fast to collect all four results.

```sh
out=$(mktemp -d)
for engine in chromium firefox
do
  yarn nx run @epa-wg/cem-components:verify-playgrounds --choices-only --browser="$engine"
  for pointer in fine coarse
  do
    for width in 320 1280
    do
      node tools/cem-components/priority-chooser-probe.mjs "$out/$engine-$pointer-$width" "$engine" "$width" "$pointer"
    done
  done
done

for engine in chromium firefox
do
  for pointer in fine coarse
  do
    node tools/cem-components/priority-chooser-probe.mjs "$out/open-$engine-$pointer" "$engine" 320 "$pointer" --immediate
  done
done
```

Local reports in `dist/reports/priority-chooser-01/` preserve the initial
failure in `pilot-firefox-320-coarse`, the paired matrix in `verified-*`
and the separate failures in `immediate-*`. The earlier `handoff-*` draft
used an incorrect server root and timed out before loading the control.
The staged probe excluded a pending page metadata edit. The Nx and zoom
checks ran against the working tree. All 3,993 retained file hashes matched.
