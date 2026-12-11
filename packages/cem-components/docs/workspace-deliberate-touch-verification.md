# Workspace deliberate-touch coverage

The approved opt-in profile waits **600ms before each tap** and reuses the
workspace property/gallery editing assertions unchanged. It is separately labelled
`deliberate-touch-600ms-before-tap`, with `workspace-deliberate-touch-*` output
paths. Default pointer timing remains unchanged. Native selection, undo, runtime,
component markup, tooltips and super-compact sizing are not modified.

The [native diagnosis](workspace-coarse-touch-diagnosis.md) explains why this
profile is separate: rapid-tap failures reproduce in plain native textarea and
input controls. A passing slower sequence does not repair or replace those raw
results. The 600ms value is a bounded test cadence, not a proven universal
threshold or physical-touch result.

## Coverage and audit

The full profile passes **168/168 coarse-input conditions**: both engines, both widths,
both pages, seven theme/system-scheme combinations and three densities. It checks
multiline editing, deletion, undo/redo, traversal, exact value restoration, editor
identity, property choices/labels/hidden state and the projected preview action.
The helper does not set selection ranges or control values through DOM setters.

Each activation records the requested delay, elapsed time before tapping and
control geometry. The audit validates the exact configuration set, distinct
profile labels, coarse media, successful unchanged assertions and all expected
changed states. Initial native control/label dimensions, semantic identities and
coupling floors are compared against the raw post-gap baseline. Prose and popup
candidates remain visible; the profile does not filter them or close spacing
policy exceptions.

Three separate Light/320px fine-pointer gallery control conditions pass with
no cadence marker or requested delay, checking the default path. Three negative
guard checks reject fine-pointer use, a raw output path, and an editor profile
using the workspace output prefix. Existing source-editor deliberate-touch
coverage retains its own helper and paths.

## Results

All four processes exit successfully. The profile includes **56 super-compact
conditions**, **5,544 changed-state observations** and **3,612 native taps**.
Every tap records a requested 600ms delay; the smallest measured elapsed interval
is about **599.37ms**, within the audit's 10ms timer tolerance.

All **1,764 initial target comparisons** preserve native control and associated-
label dimensions, semantic identity and coupling floors. The reports retain
**252 initial / 8,316 changed prose-link candidates** and **896 changed popup
candidates**; none is filtered into a conformance pass. All **136 retained
workspace evidence files** match their pre-profile hashes.

The audit, three raw timing controls, three mode/output guard checks, a negative
calibration rejecting zero elapsed delay, syntax and diff checks pass. These
results remain separate from the failed rapid-tap sequences and the passing
keyboard/popup matrices. No default delay or native-selection workaround was
added.

## Reproduction

For each browser (`chromium`, `firefox`) and width (`1280`, `320`):

```sh
mkdir -p dist/reports/workspace-deliberate-touch-logs
node tools/cem-components/target-spacing-probes.mjs \
  dist/reports/workspace-deliberate-touch-$browser-$width \
  --workspaces --deliberate-touch --pointer=coarse \
  --browser=$browser --widths=$width
printf '%s\n' "$?" > dist/reports/workspace-deliberate-touch-logs/workspace-deliberate-touch-$browser-$width.exit
```

The logs directory retains exact commands, exits and pre-run hashes. The audit
also reads the separate `workspace-edit-diagnostic-raw-control` report:

```sh
node tools/cem-components/verify-workspace-deliberate-touch.mjs
```

The resulting `workspace-deliberate-touch-verification.json` is independent of
raw pointer, keyboard and popup hit-testing reports. The original **79 workspace
failures** and **17 post-gap coarse-gallery failures** remain unresolved. Earlier
source-editor rapid-tap failures remain separate as well.

## Next

Proceed to explicit text-spacing/pointer coverage for the playground index,
the only unregistered page composition (121/122 registered). Keep browser and
physical-device investigation of native rapid-tap selection open. No shared
caret-reset or default timing change is authorized by this profile; such a
proposal would need a separate decision and selection/undo/IME verification.
Reconcile MW-10 spacing exceptions without treating rectangular geometry or this
emulated-touch profile as accessibility conformance.
