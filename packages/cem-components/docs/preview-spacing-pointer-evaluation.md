# Surface, media-preview and data-view text-spacing/pointer evaluation

Follow-up: the [surface editing diagnosis](surface-editing-diagnosis.md) reproduces
the rapid-tap failure without CEM and retains the original acceptance outcomes.
The subsequent [demo-gap review](preview-demo-gap-review.md) records layout repairs
and fresh verification without changing the native-input policy.

This batch registers the six property/gallery pages for `cem-surface`,
`cem-media-preview` and `cem-data-view`. Dedicated spacing/target fixtures now
cover 98 of 122 page compositions; 24 remain. Registration is distinct from
acceptance, especially for raw native-input failures.

## Scope

The existing enlarged-text semantic inspection is shared with the new pointer
fixture. Text-spacing checks now observe each inspected changed state, including
surface loading/empty precedence, media modes and data parse errors. Native
keyboard focus/editing/scroll-region checks remain separate from click/tap runs.

Pointer checks exercise retained projected surface inputs during busy/empty
transitions, gallery input editing, media text/document/message modes, literal
text regions, the live frame's button, data-source editing, malformed JSON and
restoration of the original rows. Native pointer activation is followed by
keyboard input for editing; emulated tap does not establish physical-touch
acceptance. The data gallery checks JSON/CSV scroll-region access, error messages
and the depth-limit notice. Semantic inspection preserves labels, state/ARIA,
positive contained geometry and iframe sandbox contracts.

Parent-document text spacing does not cross iframe document boundaries. Live
frame activation/focus is checked separately; no iframe-wide text-spacing or
all-native-select interaction claim is made. The live frame's one-way demo
button retains its transient greeting across repeated conditions; host controls
and edited data are restored. Target inventories do not enumerate iframe
internals. Supplemental tooltips, canonical styles, density tokens and all demo
markup remain unchanged.

## Reproduction

Each full matrix plans 1,008 conditions: six pages, Chromium/Firefox,
1280px/320px, fine/coarse profiles, seven theme/system-scheme combinations and
three densities. Remote font/network requests are blocked. Super-compact keeps
its existing canonical zero coupling floor; nested authored densities retain
ownership. No automatic retry, caret workaround or relaxed assertion is added.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/preview-pointer --previews --collect-failures
node tools/cem-components/text-reflow-probes.mjs dist/reports/preview-spacing-1280 cem-surface,cem-surface-gallery,cem-media-preview,cem-media-preview-gallery,cem-data-view,cem-data-view-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/preview-spacing-320 cem-surface,cem-surface-gallery,cem-media-preview,cem-media-preview-gallery,cem-data-view,cem-data-view-gallery --spacing-interactions --width=320
```

Collected batches use `preview-{pointer,spacing}-{browser}-{width}` directories
under `dist/reports/`. The narrow Chromium text-spacing pilot passes 18 conditions
in `preview-spacing-pilot`. Raw pointer pilot outcomes and traces remain in
`preview-pointer-pilot`; surface-gallery coarse input reproduces appended draft
text when restoring Images, and media-preview also records an editing failure.
The completed pilot records 68 passes and four failures across 72 conditions:
three Chromium coarse surface-gallery restorations (all densities) and one
Chromium coarse media-preview normal-density edit. Both Firefox profiles pass.
These raw outcomes are retained separately from the full runs and keyboard
results, as are the earlier Firefox native-select and Chromium editing failures.
Similar appended-text symptoms do not establish a common cause; the surface
case still needs focused/script-free diagnosis before any recovery policy.

## Results and handoff

The pointer matrix records **1,008 outcomes: 966 passes and 42 failures**.
All 16,128 closed targets are measured. Passing interactions record 3,066
changed-state observations containing 63,210 targets; failed interactions do
not contribute a completed changed-state result.

| Browser / pointer | Conditions | Passed | Failed |
| --- | ---: | ---: | ---: |
| Chromium 148.0.7778.96 / fine | 252 | 252 | 0 |
| Chromium / coarse | 252 | 210 | 42 |
| Firefox 150.0.2 / fine | 252 | 252 | 0 |
| Firefox / coarse | 252 | 252 | 0 |

All 42 failures are surface-gallery coarse-input restoration in Chromium, across
both widths, every theme/system scheme and every density. The first Filter in
“Presence and state precedence” changes to the draft successfully but restoration
appends Images, producing `Retained pointer draftImages`. Both Chromium processes
exit 1; both Firefox processes exit 0. Every failed condition retains its event
trace in `observations.json` and `failures.json`, with the last failure also in
`failure.json`. Pointer acceptance remains open. No shared recovery behavior is
introduced. The media-preview pilot failure is not erased by its passing full run.

| Candidate owner | Closed observations | Completed changed-state observations |
| --- | ---: | ---: |
| Property fields | 420 | 1,736 |
| Checkboxes | 112 | 504 |
| Radios | 420 | 2,072 |
| Links | 1,512 | 4,767 |
| Total | 2,464 | 9,079 |

These candidates need ownership/exception review; none is silently waived.
Closed counts include failed interaction conditions because geometry was measured
before input. Changed-state counts cover completed passing interactions only.

All **1,008 text-spacing conditions pass**, with **16,128 exact control
restorations**, zero restoration differences and **3,360 changed-state
observations**. All 336 super-compact page conditions restore their original
control geometry and authored styles. Both browsers' keyboard surface-gallery
editing checks pass, including the 42 configurations that fail Chromium pointer
restoration. That keyboard evidence does not resolve pointer acceptance.
Aggregate counts are retained in `dist/reports/preview-verification.json`.

The Nx declarative architecture gate,
modified-module syntax and diff checks pass. No production files or authored demo
layout change.

Diagnose the retained coarse-input surface restoration before deciding on shared
recovery. Review this family's demo spacing and utility links, preferring demo-owned
gaps and classifying projected/native controls separately. Keep native-input
acceptance and physical-device/spoken-AT checks open. Then continue dedicated
coverage with tab, step and tree-item pages. Geometric candidates are repeated
observations, not unique controls or automatic conformance findings.
