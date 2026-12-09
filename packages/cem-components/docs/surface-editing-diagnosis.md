# Chromium surface-gallery restoration diagnosis

The [preview-family matrix](preview-spacing-pointer-evaluation.md) retains 42
Chromium coarse-input surface-gallery restoration failures and separate passing
keyboard evidence. This follow-up diagnoses that sequence without changing
production code or replacing the failing acceptance check.

## Diagnostic boundary

`tools/cem-components/surface-editing-diagnostic.mjs` runs fresh documents for
live CEM, a rendered snapshot without scripts/templates or registered components,
and a minimal two-input page with inert wrappers. It preserves native tap,
Ctrl+A, insertion, Tab, return activation and restoration. States capture input
selection, document selection, active element, geometry and values; event traces
record touch/pointer/click/double-click, focus, keys, selection and input events.
The rendered copy asserts input width/height parity with its live counterpart.

Comparisons use native mouse activation, keyboard Tab/reverse-Tab, a left-edge
tap, a 500ms post-activation delay, a 500ms pause before the return tap and removal
of all styles. These are isolated diagnostic interventions, not passing retries
or changes to acceptance timing. Minimal-page repetitions inherit the source
case's viewport and pointer context but contain no density styling. No runtime,
component, demo, tooltip, theme or super-compact sizing changes are made.

```sh
node tools/cem-components/surface-editing-diagnostic.mjs dist/reports/surface-editing-full
```

Use a fresh output directory to retain previous evidence. A successful diagnostic
process exit means collection completed; inspect `edited` and `restored` for
individual outcomes. It does not mean the acceptance failures pass. The default plan runs
both browsers, 1280px/320px and normal/compact/super-compact source density, in
Light theme: 14 variants per configuration, 168 observations total. The original
acceptance matrix already spans all themes. Optional `--browser=chromium`,
`--widths=320` and `--densities=normal` restrict diagnostic collection.

## Observations

The expanded matrix records **168 observations**: all initial edits succeed;
Chromium restores correctly in **54/84** comparisons and fails in **30/84**;
Firefox restores correctly in **84/84**. These are diagnostic outcomes, not
replacement acceptance passes. Live/rendered-copy input geometry matches in all
12 browser/width/density configurations.

| Comparison | Chromium restored | Firefox restored |
| --- | ---: | ---: |
| Rapid center tap: live, rendered copy, minimal page | 0/18 | 18/18 |
| Rendered copy: left-edge tap or all CSS removed | 0/12 | 12/12 |
| Keyboard traversal: all three document types | 18/18 | 18/18 |
| Mouse click: rendered copy and minimal page | 12/12 | 12/12 |
| 500ms after each activation: rendered copy and minimal page | 12/12 | 12/12 |
| 500ms before return tap: rendered copy and minimal page | 12/12 | 12/12 |

All 30 failing Chromium observations emit `dblclick`; no passing default
comparison does. The default post-activation delay also separates the two taps,
so it cannot establish that delayed selection settles correctly. A separate
four-case Chromium experiment waits only **after the return tap**: both widths,
normal density, rendered copy and minimal page. All four still fail, retain
`dblclick` and show document-level selection after Ctrl+A. It is saved under
`surface-editing-restore-delay`:

```sh
node tools/cem-components/surface-editing-diagnostic.mjs dist/reports/surface-editing-restore-delay --browser=chromium --densities=normal --modes=inert,minimal --variants=restore-delay
```

The initial normal-density Chromium pilot
(`surface-editing-pilot`, 16 observations) reproduces failed restoration in both
live and script-free copies at both widths. Keyboard and mouse comparisons pass.
Removing styles and changing the tap point do not resolve it; the delay probe
passes. Those results are retained separately from the expanded diagnostic.

In the minimal Chromium trace, the first tap/edit succeeds. Tab moves to the
second input. A rapid tap back gives the first input DOM focus, but its selection
is `[0,0]` and the document selection still reflects the second input. That tap
emits `dblclick`. Ctrl+A leaves the first input selection collapsed and selects
the document's label text. Insertion produces `Retained pointer draftImages`
instead of replacing the draft with `Images`. Events are not cancelled and the
input remains connected. The live and rendered-copy traces show the same
selection/value signature.

This establishes that CEM runtime handlers and theme CSS are not required for
this reproduction. The double-click event and before-return-tap timing comparison
implicate rapid touch/selection handling; they do not establish Chromium's
internal root cause, a universal timing threshold or physical-device behavior.
The earlier textarea issue had different controls and symptoms, so this is not
proof of a single cause for all retained native-editing failures.

## Handoff

Keep all 42 raw acceptance failures, the media-preview pilot failure and separate
keyboard evidence. Do not add a shared caret reset or silently slow the failing
acceptance sequence based on this diagnostic. Browser/physical-device confirmation
remains open; deliberate single-tap coverage, if added, must be named separately
from the retained rapid sequence.

Next review preview-family demo gaps and utility links (952 closed non-link and
1,512 link candidates), then extend to tab, step and tree-item. Any proposed
shared focus/selection policy needs an explicit decision. Clear context after
this diagnostic is committed and pushed; resume from this report and `docs/todo.md`.
