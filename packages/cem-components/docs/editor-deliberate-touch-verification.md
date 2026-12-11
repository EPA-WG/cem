# Separate source-editor deliberate-touch coverage

The approved follow-up adds an opt-in **deliberate-touch** profile for the two
source-editor pages. It waits 600ms after scrolling a target into view and before
each native emulated tap. Native selection, editing, undo/redo and restoration
assertions are the same assertions used by the raw pointer fixture.

This profile is separate evidence. It does not replace the raw rapid-tap runs,
resolve the Chromium selection issue, or establish a universal timing threshold.
The [diagnosis](editor-coarse-touch-diagnosis.md) reproduces the focus/selection
mismatch without the CEM runtime. Production runtime, component markup, demos,
tooltips and super-compact sizing are unchanged.

## Separation and guards

`--deliberate-touch` requires `--editors --pointer=coarse` and interaction mode.
Its output directory name must contain `deliberate-touch`; the raw mode refuses
such directories. Validation happens before report files are removed or written.
Three negative checks reject incompatible mode/directory combinations and verify
that pre-existing sentinel reports remain unchanged.

Each observation, summary and interaction result identifies the deliberate-touch
profile. Failure/startup diagnostics also carry its label. Every activation
records the requested 600ms wait and the measured elapsed time before tapping.
The default raw interaction helper has no new delay, and the shared editor
assertion helper is unchanged. A separate Chromium Light/320px fine-pointer
control run passes all three densities with no deliberate-touch metadata.

## Matrix and evidence

The complete matrix passes **168/168 coarse-input conditions**, including **56
super-compact**: two engines × two pages ×
two widths × seven theme/system-scheme combinations × three densities. This is
half the size of the earlier 336-condition fine/coarse pointer matrix because
this profile deliberately covers only coarse input.

All four batches exit zero. The audit checks **2,856 changed-state observations**
and **2,268 native tap activations**; the shortest measured wait is **599.43ms**
for the requested 600ms delay. All **2,016 initial native control/label dimension
comparisons** match the retained raw reports within 0.1px, with unchanged zone
and guard values. No demo-control or utility-navigation spacing candidate remains;
**84 initial and 1,428 changed prose-link observations** stay explicitly recorded.

SHA-256 checks confirm **26 retained evidence files are byte-for-byte unchanged**,
including the raw pointer failures and independent keyboard reports. The three
raw-path control conditions also pass. Syntax/diff checks, three invalid-mode
calibrations and the missing-profile negative calibration pass.
`dist/reports/editor-deliberate-touch-verification.json` records the audited totals.

Fresh reports live under `dist/reports/editor-deliberate-touch-{browser}-{width}`.
The `editor-deliberate-touch-logs` directory retains commands, logs, exit codes,
guard calibration and a pre-run SHA-256 inventory of the prior raw pointer and
independent keyboard reports. The audit checks exact unique coverage, outcome
and profile labels, activation timing, document overflow, native dimensions,
associated label areas, density floors and prose-link classification. It verifies
all retained report hashes after the new matrix completes.

No physical-device, native-zoom, assistive-technology or WebKit result is claimed.
Prose-link observations remain separate from utility-navigation candidates.

## Reproduction

For each browser (`chromium`, `firefox`) and width (`1280`, `320`):

```sh
mkdir -p dist/reports/editor-deliberate-touch-logs
node tools/cem-components/target-spacing-probes.mjs \
  dist/reports/editor-deliberate-touch-$browser-$width \
  --editors --collect-failures --deliberate-touch --pointer=coarse \
  --browser=$browser --widths=$width
printf '%s\n' "$?" > dist/reports/editor-deliberate-touch-logs/editor-deliberate-touch-$browser-$width.exit
```

Run the raw-path control separately:

```sh
node tools/cem-components/target-spacing-probes.mjs \
  dist/reports/editor-deliberate-raw-control --editors \
  --pages=cem-source-editor --pointer=fine --themes=light \
  --widths=320 --browser=chromium
```

With the retained pre-run hash inventory, after all four batches finish:

```sh
node tools/cem-components/verify-editor-deliberate-touch.mjs
```

## Next

Extend text-spacing and pointer checks to workspace property/gallery pages, then
the playground index. Keep the Chromium rapid-tap issue open with its 15 retained
failures and earlier pilot evidence; keep the prior 336 passing keyboard conditions
separate. Dedicated page registration remains 119/122, and MW-10 remains open.
