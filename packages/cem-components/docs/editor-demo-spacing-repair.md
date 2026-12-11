# Source-editor demo spacing repair

The property playground now uses the existing `.property-fields-host` class to
space produced controls. Its selection-direction options use `.property-options`
inside the original fieldset. Both pages' standalone utility-link paragraphs use
`.demo-link-group`, with the dot separators removed. Anchor text, destinations,
order and self-links are preserved; the sentence-level links stay in prose.

These are demo composition changes. No canonical component CSS, runtime,
control declaration, binding, tooltip or density token changes. The shared
wrappers preserve native input dimensions and associated label hit areas while
adding separation between controls. The original fit and dir groups are unchanged.

The implementation follows the [ownership review](editor-spacing-ownership-review.md).
Modern Web Guidance's `form-factor-adaptation` rule, “Leave enough space around
controls,” supports the demo gaps; “Links inside sentences are exempt” supports
keeping prose observations separate. The project's explicit super-compact policy
continues to own zero zone/guard/halo floors.

## Evidence and limits

Fresh pointer reports are under `dist/reports/editor-gap-pointer-*`; independent
keyboard/text-spacing reports are under `dist/reports/editor-gap-spacing-*`.
`editor-gap-logs` retains commands, logs and process exits. Original reports,
including the earlier coarse-input pilot failures, are unchanged. These runs use
Chromium and Firefox at 1280px and 320px, fine/coarse input emulation, all seven
theme/system-scheme combinations and all three densities. They do not establish
physical-device, assistive-technology, native-zoom or WebKit acceptance.

The pointer matrix completed **336 unique conditions**, including **112
super-compact**: **321 passed and 15 failed**. Firefox passed all 168; Chromium
passed 153, with six failures at 1280px and nine at 320px. All failures are coarse
input on the gallery. They remain raw failures with nonzero process exits.

The paired audit checks all 336 initial observations and **5,277 completed changed
states**. No property-control or utility-navigation spacing candidate remains.
The only remaining candidates are **168 initial and 2,595 changed prose-link
observations**, retained without filtering. The 15 failed conditions leave **435
changed states unavailable**; no claim is made about their completed geometry.
Across **24,192 control comparisons**, native control dimensions and associated
label areas match the pre-repair reports within the 0.1px comparison tolerance.
Target identities, order, zone and guard values are unchanged.

The pointer rerun reproduces the Chromium coarse-input failure in the gallery's
“Unsupported language” sample: the source stays unchanged after native typing.
All 15 event traces record focus, Ctrl+A and `beforeinput`, with no subsequent
`input` event. These outcomes remain failures. A completed spacing observation
or an independent keyboard pass does not convert a failed pointer interaction into a pass. Failed
runs do not return completed changed-state geometry; that missing evidence remains
explicit in the audit.

The independent keyboard/text-spacing matrix passes **336/336 conditions**,
including **112 super-compact**, with **10,416 control restorations and zero
differences**, **6,888 changed-state reflow observations**, and **1,680 native
focus round trips**. Of those round trips, 1,596 cross non-editable boundaries
and preserve the exact end caret; 84 cross editable boundaries and retain the
approved native collapsed-caret behavior. Editing after return and source/DOM
identity checks pass. All four keyboard processes exit zero.

`dist/reports/editor-demo-spacing-verification.json` reconciles both matrices;
`editor-demo-spacing-pointer-verification.json` retains the independent pointer
audit. The successful audit does not reclassify any pointer failure.

## Reproduction

For each browser (`chromium`, `firefox`) and width (`1280`, `320`):

```sh
mkdir -p dist/reports/editor-gap-logs
node tools/cem-components/target-spacing-probes.mjs \
  dist/reports/editor-gap-pointer-$browser-$width \
  --editors --collect-failures --browser=$browser --widths=$width
printf '%s\n' "$?" > dist/reports/editor-gap-logs/editor-gap-pointer-$browser-$width.exit
node tools/cem-components/text-reflow-probes.mjs \
  dist/reports/editor-gap-spacing-$browser-$width \
  cem-source-editor,cem-source-editor-gallery --spacing-interactions \
  --browser=$browser --width=$width
printf '%s\n' "$?" > dist/reports/editor-gap-logs/editor-gap-spacing-$browser-$width.exit
```

After all four browser/width pairs finish, run:

```sh
node tools/cem-components/verify-editor-demo-spacing.mjs
```

Retain raw reports and nonzero pointer exits instead of stopping before
recording them. `--pointer-only` audits the
completed pointer evidence independently.

The audit checks exact unique coverage, process exits against recorded outcomes,
semantic target identity, native input/label dimensions and density floors against
the retained pre-repair pointer reports. It rejects spacing candidates outside the
identified prose pair and checks keyboard restoration and native selection
ownership. Its successful completion means the evidence is consistent, not that
all interactions pass. The browser fixtures and their acceptance assertions are
unchanged. Negative calibration rejects a changed native control width and an
unexpected spacing owner using isolated report copies. Syntax and diff checks
pass; the Nx declarative architecture gate passes from cache.

## Next

The [coarse-touch diagnosis](editor-coarse-touch-diagnosis.md) now reproduces the
selection failure without the CEM runtime. The approved follow-up adds
[separate deliberate-touch coverage](editor-deliberate-touch-verification.md),
keeping raw failures and the separate keyboard evidence. Workspace property/gallery and
playground-index text-spacing/pointer coverage follow; dedicated registration is
still 119/122, and MW-10 remains open.
