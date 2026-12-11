# Source-editor coarse-touch selection diagnosis

The retained Chromium failures are reproduced without the CEM runtime. During
rapid successive taps after scrolling, the next editor receives focus while the
document selection remains in the previous editor. Ctrl+A then fails to select
the next editor's contents. The editing result depends on the surrounding markup:
the gallery produces no edit, while a small native example prepends text instead
of replacing it.

This establishes a native browser interaction problem under the tested sequence;
it does not identify the exact Chromium recognizer or internal defect. In
particular, these results do not justify a CEM caret-reset workaround yet. No
production runtime, component, demo, tooltip, density token or acceptance helper
changes in this investigation.

## Evidence

The existing acceptance results remain unchanged: [demo spacing verification](editor-demo-spacing-repair.md)
records 321 pointer passes and 15 raw Chromium coarse-input failures, independently
of 336 passing keyboard conditions. New diagnostics are stored in separate
`dist/reports/editor-touch-*` and `editor-native-touch-*` directories.

| Comparison | Cases | Observed result |
| --- | ---: | --- |
| Full live gallery sequence, Chromium (post-dispatch trace) | 6 | All fail at Unsupported language |
| Full script-free gallery sequence, Chromium (post-dispatch trace) | 6 | Same failure in all six |
| Full live sequence with 600ms before each tap | 6 | All exact editing assertions pass; separate diagnostic only |
| Full live sequence with scripted reveal suppressed | 6 | Same failure; zero reveal calls recorded |
| Short gallery transition, live / script-free / reveal-suppressed | 72 | Exact replacement succeeds throughout |
| Two native editors without scrolling, simple preparation | 20 | Exact replacement succeeds throughout |
| Two native editors without scrolling, multiline/undo preparation | 20 | Exact replacement succeeds throughout |
| Two native editors separated by scrolling, repeated variants | 60 | 48 exact replacements; 12 Chromium prepends |

Full-sequence comparisons run three fresh pages per width (1280px and 320px),
using Light/normal and coarse input emulation. Tracing records native focus,
selection, keyboard, beforeinput/input and editing-DOM mutations without setting
the selection or cancelling events. At the final editor, `beforeinput` remains
uncancelled in a post-dispatch timer; no subsequent `input` arrives. The earlier
initial traces are retained separately; the post-dispatch reruns confirm this
without relying on microtask timing. Removing
scripted reveal does not change this result. The unchanged assertion helper is
used; diagnostic outcomes are not passing retries of failed acceptance cases.

The script-free comparison loads a rendered gallery snapshot in a new document,
with script elements removed and no registered CEM custom elements or runtime.
Read-only host `.value` getters expose the native plaintext DOM to the existing
assertion helper. They add no editing, selection, rendering or input behavior.
Native rendering still uses the gallery's CSS. This distinguishes absence of the
application runtime from absence of all diagnostic JavaScript.

The short transition passes even in the live gallery. The full sequence therefore
matters; the language type and the mere presence of the last two editors are not
sufficient explanations. Short-transition variants run sequentially and are
negative controls, not a replacement for the fresh-page full-sequence failures.

## Small native reproduction

Two plain `<pre contenteditable="plaintext-only" tabindex="0">` elements need no
CEM runtime or application event handlers. Separate them vertically so that
scrolling places each editor's center at the same viewport coordinates before its
tap. Prepare the first editor using native multiline insertion, undo/redo and
restoration, then tap the second editor, press Ctrl+A and insert replacement text.

Three trials per engine, width and variant produce this result:

| Variant | Chromium (six cases each) | Firefox (six cases each) |
| --- | --- | --- |
| Rapid center tap | Prepends instead of replacing | Replaces correctly |
| Tap near the text | Replaces correctly | Replaces correctly |
| Mouse click | Replaces correctly | Replaces correctly |
| Wait 500ms **after** the center tap | Still prepends | Replaces correctly |
| Wait 600ms **before** the center tap | Replaces correctly | Replaces correctly |

The failing native cases initially focus the target while its selection remains
in the previous editor. Ctrl+A collapses the caret at the target start rather than
selecting its contents; insertion then prepends `Changed source`. This is a
related selection failure, not an assertion that the small example reproduces
the gallery's exact no-input symptom. Its event traces retain the actual inserted
text and pointer coordinates. The raw `changed` field means exact expected
replacement, not whether any mutation occurred.

The deliberately delayed case tests a bounded diagnostic condition. It is not a
proven universal delay threshold, a physical-touch result, or permission to add
sleeps to acceptance tests. Firefox and the unscrolled controls pass, keeping this
claim specific to the tested Chromium scroll/tap sequence.

## Reproduction

```sh
node tools/cem-components/editor-touch-selection-diagnostic.mjs dist/reports/editor-touch-selection-postdispatch
node tools/cem-components/editor-touch-selection-diagnostic.mjs dist/reports/editor-touch-selection-native-postdispatch --native-snapshot
node tools/cem-components/editor-touch-selection-diagnostic.mjs dist/reports/editor-touch-selection-no-reveal --suppress-reveal
node tools/cem-components/editor-touch-selection-diagnostic.mjs dist/reports/editor-touch-selection-deliberate --tap-delay=600
node tools/cem-components/editor-touch-layout-diagnostic.mjs
node tools/cem-components/editor-native-touch-diagnostic.mjs dist/reports/editor-native-touch-simple-final
node tools/cem-components/editor-native-touch-diagnostic.mjs dist/reports/editor-native-touch-history-final --full-edit
node tools/cem-components/editor-native-touch-diagnostic.mjs dist/reports/editor-native-touch-scrolled-repeat --scrolled --full-edit --repeat=3
```

Diagnostic scripts exit normally after recording their outcomes, including
failures; their exit status is not an acceptance result. Earlier failed reports
and the independent keyboard evidence are retained unchanged. Syntax and diff
checks pass. No new all-theme acceptance matrix is claimed.

## Approved follow-up

The separate full-gallery 600ms-before-tap comparison passes six fresh-page
trials. This is Light/normal diagnostic evidence, not a new all-theme acceptance
result or a repair of the raw failures.

The approved follow-up retains rapid-tap failures as an open browser-interaction
issue and adds [separately labelled deliberate-touch coverage](editor-deliberate-touch-verification.md). Keep those outcomes
separate from raw rapid-tap and keyboard acceptance. An application workaround
would need a distinct decision to change shared native selection behavior,
followed by selection, undo, IME and physical-touch verification. No such behavior
change is included here.

Workspace property/gallery and playground-index coverage remain next after the
editor follow-up. MW-10 remains open, with dedicated page registration at 119/122.
