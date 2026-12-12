# Three-row demo toolbar adoption

The owner approved the reviewed layout on 2026-12-11. The shared
`cem-gallery-page` declaration now places the heading, Playground link and
Theme controls in three explicit rows at the existing `max-width: 40rem`
breakpoint (inclusive). Wider viewports retain the previous flex arrangement.

The two control rows reserve space from the same canonical height metrics used
by the existing demo label. The native controls keep their intrinsic sizes,
including authored super-compact sizing on coarse input. The patch changes only
demo CSS: no component declarations, runtime, selection handling, event timing,
tooltip policy or density tokens change. Compact demos gain the extra Theme
row that the owner accepted.

## Verification scope

The final evidence audit records **120 delayed-startup passes, 24 text-spacing
passes and 24 boundary passes**. Two additional boundary cases fail at 641px;
ten planned cases remain unrun after those failures. All 340 native control
comparisons collected before the outcome assertion preserve dimensions. The
all-theme comparison preserves 20,160 baseline content-target sizes and 672
header-control measurements, and all 161 historical file hashes match.

All 22 gallery, tooltip and theme-switch stories pass, including the retained
native-selection regression. Four source/package previews pass for the index
and theme-switch gallery. An initial Nx invocation stopped in the CLI build
on unresolved generated package exports, before stories ran. With the preview
build complete, the same story command passed on retry without a source/config
change. The initial log is retained as
`dist/reports/toolbar-adoption-build-attempt.txt`; its precise build-time cause
was not established.

The shipped-layout runner uses `--verify-toolbar`, not the old response-only
`--toolbar-rows` transform. It verifies the actual grid/flex breakpoint, compares
native control dimensions with the original flex layout on the same nodes,
checks Tab/reverse-Tab order, and exercises native theme selection, closed popup,
trigger focus return and link navigation. Each delayed resource remains blocked
for 12 animation frames before release. Outputs use fresh directories.

- Startup: five resources × two widths (320/1280px) × three densities × two input
  profiles × Chromium/Firefox.
- Boundary: 639/640/641px with icon-button registration delayed, all densities
  and both input profiles in both engines.
- Text spacing: 320/1280px, all densities and both profiles, delayed icon-button
  registration in both engines.
- Settled geometry: native theme selection across all themes/densities, baseline
  and text spacing, compared with the previous inert-popup reports. External
  storage publication is not substituted with native-menu evidence.

The retained [review](narrow-toolbar-layout-review.md) describes the original
pilot at `5afd7285`. Its audit now reads the declaration from that revision to
preserve the historical pre-adoption assertion. The new adoption audit checks
that shipped source exactly matches the approved transformation. Older 64px,
53px and 190px startup failures remain raw evidence; their reports are never
overwritten by passing runs.

The all-theme runs complete 168 configurations / 336 states; 672 native header
control measurements are unchanged. The boundary failures below came from new
639/640/641px coverage, absent from the earlier 320/1280px pilot. They do not
justify repeating already-completed component-family matrices.

The first Firefox startup process exited 143 after saving 30 passing cases,
without a browser assertion; the termination cause was not established. Preserve
that partial report and `termination.json`. Only the remaining 30 cases were
collected, all passing, in three fresh batches (theme-switch at 1280px, icon and
dropdown at both widths).
The audit joins these reports by unique resource/width/input/density keys. This
is complete case collection, not an uninterrupted Firefox sequence pass.

## Reproduction

Use fresh output paths. Repeat the commands for Firefox and its output suffix.

```sh
node tools/cem-components/index-header-composition-probes.mjs \
  dist/reports/toolbar-adopted-startup-chromium --browser=chromium \
  --assert-inert-popup --verify-toolbar
node tools/cem-components/index-header-composition-probes.mjs \
  dist/reports/toolbar-adopted-boundary-chromium --browser=chromium \
  --widths=639,640,641 --resource=cem-icon-button.xhtml \
  --assert-inert-popup --verify-toolbar
node tools/cem-components/index-header-composition-probes.mjs \
  dist/reports/toolbar-adopted-spacing-chromium --browser=chromium \
  --resource=cem-icon-button.xhtml --assert-inert-popup --verify-toolbar --text-spacing
node tools/cem-components/index-link-review-probes.mjs \
  dist/reports/index-review-fragments-toolbar-chromium --mode=fragments \
  --browser=chromium --header-themes --native-header-theme
node tools/cem-components/verify-toolbar-adoption.mjs
node tools/cem-components/verify-narrow-toolbar-review.mjs
node tools/cem-components/verify-theme-inert-popup.mjs
node tools/cem-components/verify-index-header-composition.mjs
```

The retained Firefox continuations use `--resource=cem-theme-switch.xhtml
--widths=1280`, `--resource=cem-icon.xhtml`, and `--resource=cem-dropdown.xhtml`,
respectively, with output suffixes `startup-firefox-theme-remainder`,
`startup-firefox-icon`, and `startup-firefox-dropdown`. All retain
`--browser=firefox --assert-inert-popup --verify-toolbar`.

Local reports/screenshots live under `dist/reports/toolbar-adopted-*` and
`dist/reports/index-review-fragments-toolbar-*`. Counts and preservation checks
are emitted to `toolbar-adoption-verification.json`. The audit reports
`sampledStartupCasesAccepted: false` because of the retained wide-boundary
failures. Its successful exit verifies the evidence, not universal timing
acceptance, physical-device confirmation or closure of native-input failures.

## Remaining work

The 641px boundary cases fail in the unchanged **wide flex** layout:
normal-density, fine-input, delayed icon buttons shrink the heading's available
width from about 424px as controls finish loading. The heading needs another
line, moving the first content link from y=173 to y=213 (**40px**). The 639/640px
cases pass; Firefox independently records **41px** at the same width/density/input.
Each engine passes 12 boundary cases, then stops on its first wide-layout failure;
the remaining five cases per engine are unrun, not passes. The approved grid is
inactive at 641px. This is not repaired by the
narrow-layout change. The runner retains its original failing assertion and
stops that boundary batch rather than silently accepting or skipping the case.

Stop for a separate wide-layout decision. Recommend reviewing a full-width
heading above the control row for wider layouts, with native sizes preserved.
The subsequent [REM sizing review](wide-toolbar-rem-review.md) verifies this
candidate and identifies the width-allocation cause. The owner then approved
the [wide-header adoption](wide-toolbar-adoption.md); new passing evidence is
separate from these retained raw failures.
Do not expand the breakpoint or change that layout as part of this approval.
After that decision, isolate Firefox external-storage publication against the prior composition,
then reconcile MW-10 exceptions. Preserve the stored-dark/page-light failure,
native rapid-tap failures and separately labelled keyboard/deliberate-touch
evidence. Completed component-family matrices need no blanket rerun.
