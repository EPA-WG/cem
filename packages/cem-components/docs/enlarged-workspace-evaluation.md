# Enlarged workspace checks

Date: 2026-12-06. The corrected Light Chromium pilot measures **12 conditions**:
all six 200% conditions pass interactions, and all six 400% conditions fail
focused-textarea viewport containment. This is diagnostic coverage, not MW-10
acceptance. The full 210-condition matrix remains open pending a behavior decision
and investigation of gallery clipping candidates.

## Added probes

The property and gallery routes now participate in the native zoom runner.
Property checks use the actual custom combobox keyboard contract (Enter,
Home/ArrowDown, Enter) to change and restore layout, appearance, direction and
fit. They verify expected region visibility and retained projected textarea
identity, native multiline input/deletion, undo/redo, blur persistence and source
restoration. Label bindings and hidden-state recovery are exercised and restored.

Gallery checks cover the five authored theme wrappers, bounded desktop and
independent project examples, browser/flush region visibility, and focus/Enter
on the projected preview action. The preview button has no application command
in this demo; the probe does not claim that it opens a new window. Authored theme
wrappers retain their own themes. The property preview also retains its authored
`cem-theme-native` class; its surrounding property controls inherit the matrix.

The final editing stops use reverse-then-forward traversal to stay inside the
document. Focus assertions require active focus, `:focus-visible` and full
viewport containment. There is no probe-side scrolling, simulated DOM input,
weakened visibility assertion or test-only gallery markup. No production CSS,
runtime, tooltip or density behavior changed in this batch.

## Failures and pending decision

At 400% page zoom, Chromium's viewport is 320 by 228 CSS pixels:

| Page | Densities | Textarea height | Bottom edge | Result |
| --- | --- | --- | --- | --- |
| Property | All three | 132px | 235.13–235.23px | About 7px below viewport |
| Gallery, Bounded desktop workspace | All three | 195px | 250.99px | About 23px below viewport |

These are projected native textareas, not `cem-source-editor` controls. The
previously approved `plaintext-editor` focus-reveal repair therefore does not
own them. The proposed next step is an **opt-in shared focus-reveal capability**
for the workspace's projected controls, revealing a focused control that fits
the viewport while retaining stale-focus/disconnect guards. It would preserve
the native examples and keep reusable behavior in `cem-elements`. The alternative
presented to the owner is replacing textarea examples with `cem-source-editor`.
No capability implementation has been authorized or applied yet.

Geometry also reports **7–20 example clipping candidates** and **0–4 documentation
clipping candidates** per gallery condition. They include themed preview prose
and the Bounded desktop workspace / Independent project preview examples, with
`cem-demo-element` reported as the clipping ancestor. Diagnose their actual
scroll/layout behavior independently; focus reveal alone must not be treated as
closing clipping or bounded-layout acceptance. Property conditions have no
non-code clipping or text-edge candidates. All 12 conditions pass document-width
reflow checks, which do not by themselves establish usable nested content.

## Verification and reproduction

All **20 workspace/tooltip stories** and the declarative architecture gate pass.
The corrected pilot writes final observations and reports six interaction failures;
the execution session later reports exit 143 during shutdown, so it is not a
clean successful process run.
Native calibration, document-width and super-compact reset checks complete.
There is no Firefox or full-theme acceptance claim.

```sh
node tools/cem-components/native-zoom-probes.mjs \
  dist/reports/enlarged-workspace-keyboard-pilot chromium-page \
  cem-workspace,cem-workspace-gallery --interactions --assert-reflow --representative
```

Evidence is under `dist/reports/enlarged-workspace-keyboard-pilot/`, including
final observations and `interaction-failures.json`. The earlier
`enlarged-workspace-pilot` is excluded: it treated custom comboboxes as native
selects and tried to find the preview button by its title rather than its actual
accessible name. Those probe errors are corrected; production behavior was not
changed to accommodate them.

Next: resolve capability ownership, investigate gallery clipping, add appropriate
regressions and complete all 210 Chromium page-zoom, Firefox page-zoom and Firefox
text-resize conditions. Preserve supplemental tooltips and super-compact sizing.
After workspace closure, the playground index is the remaining HTML page;
MW-11 WebKit, physical input and assistive-technology checks remain separate.
