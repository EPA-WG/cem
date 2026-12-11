# Workspace coarse-touch editing diagnosis

The workspace selection failures reproduce without the CEM runtime. In Chromium's
emulated-touch sequence, a native textarea or input receives focus, but Ctrl+A
leaves its reported selection collapsed. Subsequent insertion concatenates text
instead of replacing the value. No input cancellation is needed to reproduce it.

This identifies a native browser interaction failure under the tested sequence,
not its exact internal cause. It does not establish physical-touch behavior or
justify resetting selection in CEM. No production runtime, component, demo,
tooltip or super-compact sizing changes are included.

The recorded engines are Chromium **148.0.7778.96** and Firefox **150.0.2**.

## Full-gallery comparisons

Three fresh pages per width (1280px and 320px) use Light/normal and coarse-input
emulation. They run the existing workspace gallery assertion helper unchanged.
Tracing reads native selection offsets and records focus, pointer, keyboard and
input events, including cancellation status after dispatch. It never sets a
selection range, edits through DOM setters or cancels an event.

| Comparison | Cases | Outcome |
| --- | ---: | --- |
| Chromium live gallery, default timing | 6 | All fail at dark workspace |
| Chromium rendered snapshot without runtime | 6 | Same failure in all six |
| Chromium, 600ms before each tap | 6 | All exact editing assertions pass |
| Chromium, 500ms after each tap | 6 | All exact editing assertions pass |
| Chromium mouse clicks in coarse context | 6 | All exact editing assertions pass |
| Firefox live gallery, default timing | 6 | All exact editing assertions pass |

The failing dark-workspace textarea starts with `{section | Supplier availability}`.
After Ctrl+A, its reported selection is still `[0, 0]`. Insertion produces
`Workspace pointer draft\nSecond line{section | Supplier availability}` rather
than replacing the source. The recorded `beforeinput` is uncancelled and input
arrives. This differs from the earlier source-editor contenteditable no-input
symptom; the workspace result is not inferred from that diagnosis.

The snapshot is a rendered gallery loaded into a fresh document after removing
script elements. It has no CEM runtime or registered `cem-workspace`; native
textareas require no `.value` adapter. Gallery CSS and rendered markup remain.
Read-only tracing is still present, so “without runtime” does not mean without
any diagnostic JavaScript.

The after-every-tap comparison changes the interval before later taps as well.
For example, the first wide live trial has about 234ms between the first two
pointer-down events, versus about 800ms with the after-tap delay and 817ms with
the before-tap delay. Both taps land at essentially the same viewport coordinates
after scrolling. These are observed intervals, not a universal threshold.
The minimal comparison below isolates waiting after the target tap.

## Native textarea and input controls

The standalone fixture contains only plain native controls and static CSS, with
read-only trace listeners. Each engine/width/scenario/variant has three fresh-page
trials: **180 primary cases**, of which **156 replace exactly and 24 fail**.
All 90 Firefox cases pass. Chromium's failures are confined to rapid center taps
and waiting 500ms after the target tap in the two susceptible scenarios.

| Scenario and engine | Center | Near text | Mouse | 500ms after target tap | 600ms before target tap |
| --- | ---: | ---: | ---: | ---: | ---: |
| Chromium, scrolled textarea pair | 0/6 | 6/6 | 6/6 | 0/6 | 6/6 |
| Chromium, unscrolled textarea pair | 6/6 | 6/6 | 6/6 | 6/6 | 6/6 |
| Chromium, return to same input | 0/6 | 6/6 | 6/6 | 0/6 | 6/6 |
| Firefox, each of the three scenarios | 6/6 | 6/6 | 6/6 | 6/6 | 6/6 |

For the textarea pair, native multiline editing, undo/redo, Tab/reverse-Tab and
restoration prepare the first textarea. Scrolling brings the second textarea
to the corresponding viewport position before tapping it. Failed replacement
produces `Changed sourceOriginal target`. The unscrolled pair is a negative
control, not a retry of the failure.

For the input case, a native edit writes `Changed label`, Tab leaves the input,
and another tap returns to that same control before Ctrl+A/restoration. Failure
produces `Changed labelPrevious source`. The reported selection remains `[0, 0]`
even though text is appended; do not infer the actual insertion position solely
from those offsets. This reproduces the concatenation class seen in the retained
property-field failures, despite the post-gap property matrix passing.

Waiting after the target tap leaves both minimal failures intact. Together with
near-text/mouse and before-tap results, this points to tap history/coordinates as
relevant factors, without proving a particular Chromium gesture recognizer.
Neither result supports an application caret-reset workaround.

The initial 180-case native run is retained separately. Some final post-dispatch
timers had not fired when that first trace was saved. The primary post-dispatch
rerun waits one zero-delay timer only **after capturing the final edited value**,
before saving the trace. It preserves the input sequence and records uncancelled
final beforeinput events. Both runs retain their own outcomes; no failure was
converted into a passing retry.

## Reproduction and preservation

```sh
node tools/cem-components/workspace-touch-editing-diagnostic.mjs dist/reports/workspace-edit-diagnostic-live --mode=live
node tools/cem-components/workspace-touch-editing-diagnostic.mjs dist/reports/workspace-edit-diagnostic-snapshot-chromium --mode=snapshot
node tools/cem-components/workspace-touch-editing-diagnostic.mjs dist/reports/workspace-edit-diagnostic-before-delay-chromium --mode=before-delay
node tools/cem-components/workspace-touch-editing-diagnostic.mjs dist/reports/workspace-edit-diagnostic-after-delay-chromium --mode=after-delay
node tools/cem-components/workspace-touch-editing-diagnostic.mjs dist/reports/workspace-edit-diagnostic-mouse-chromium --mode=mouse
node tools/cem-components/workspace-touch-editing-diagnostic.mjs dist/reports/workspace-edit-diagnostic-live-firefox --mode=live --browser=firefox
node tools/cem-components/workspace-native-editing-diagnostic.mjs dist/reports/workspace-edit-diagnostic-native-postdispatch
node tools/cem-components/verify-workspace-edit-diagnosis.mjs
```

Diagnostic scripts record outcomes and exit normally even when editing fails.
Their exit code is not an acceptance pass. `workspace-edit-diagnosis-verification.json`
audits exact case coverage, values, selection/cancellation evidence and retained
hashes. The pre-investigation inventory contains 122 earlier workspace evidence
files, all hash-identical. Negative calibration rejects a cancelled-input trace
or a noncollapsed selection substituted into a failed case. Syntax/diff checks
pass. These diagnostics do not replace the original 79 workspace failures,
17 post-gap coarse-gallery failures, or independent keyboard/popup checks.

## Approved follow-up

The user approved separately labelled deliberate-touch workspace coverage while
keeping all rapid-tap failures open. The [deliberate-touch verification](workspace-deliberate-touch-verification.md)
uses 600ms before each tap with unchanged editing assertions. It does not change
default timing or native selection, and it is not evidence that rapid-tap or
physical-touch failures are repaired. Browser/physical-device follow-up remains
open independently; playground-index coverage follows the separate profile.
