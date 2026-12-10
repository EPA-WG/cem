# Shared editor terminal-newline initialization

Shared plaintext-editor initialization now checks whether the browser needs a
terminal caret placeholder before appending `<br>` to source ending in LF.
Chromium retains its placeholder for native whole-source selection. Firefox
omits the extra initial line that previously made restored editor height shrink
from 132px to 128px. The [original pilot and investigation](editor-spacing-pointer-evaluation.md)
remain historical evidence, including the separate Chromium coarse-input failure.

## Runtime behavior

The probe uses an isolated, connected, invisible plain `<pre>` and a collapsed
Range at the end of `one\n\n`. A missing caret rectangle means the existing
placeholder is needed. It never focuses the probe or modifies the live selection.
The temporary node is removed in `finally`, and a WeakMap caches the measured
result per Document. Inline probe styles isolate its measurement from page styles.

Documents without a browsing context or measurable layout keep the old placeholder
fallback without caching it. A later measurable initialization can probe again.
The check runs only while writing changed external/initial source ending in LF;
native input, composition, selection mapping and undo-owned DOM remain unchanged.
No UA detection, editor-local layout workaround, tooltip change or density-token
change is introduced.

## Verification

The built runtime passes **120 native initialization cases**: Chromium/Firefox ×
editable/readonly/hidden initialization × text spacing on/off × ten source buffers.
Buffers cover LF, repeated LF, CRLF, repeated CRLF, newline-only text, Unicode
including an astral character, empty text and text without a terminal newline.

Each case checks exact initial text/value, preserved outside focus and selection,
one measured probe per document, no leftover probe, complete native Select All,
whole-source replacement, stable DOM during a status render, native undo/redo,
restored initialized height and retained editor identity. Readonly mode also
rejects typing before being made editable. Hidden editors initialize before
being revealed. All checks pass; no fixture normalizes the editor DOM.

The two existing source-editor/capability story files pass **12 stories**, including
native multiline paste, terminal newline/CRLF replacement, composition, source
paint, focus reveal and lifecycle coverage. `cem-elements:build` also passes.

The separate diagnostic now supports `legacy-placeholder` and `current`
initialization, making the original behavior reproducible on the repaired runtime.
It modifies only isolated diagnostic initial DOM, before native editing, and keeps
historical report directories intact.

The eight-condition legacy/current comparison retains Firefox's -4px difference
in both legacy cases and records zero height differences for all current cases.
Whole-source selection and undo/redo pass throughout.

The full pointer matrix passes **336 unique conditions**, including **112
super-compact**, across both pages, engines, widths, input profiles and all seven
theme/system-scheme combinations. It returns **5,712 changed states**. The
**1,400 initial** and **15,064 changed-state** spacing candidates still need owner
review; these counts are not conformance judgments.

Keyboard/text-spacing records **210 passes**, **2 failures** and **124 unrun**
conditions. Both complete 320px batches pass all 84 conditions each, including the
previous Firefox restoration failure. Passing conditions include 70 super-compact
cases, **6,594 exact control restorations** and **3,864 changed-state observations**.

At 1280px, both engines pass the 21 fine-pointer property conditions, then stop
on the Light/normal gallery's caret assertion: after Tab away and back, selection
is `[0, 0]` instead of ending at 382. Each batch leaves 62 conditions unrun.
A separate comparison serves the plaintext-editor module from `676e3067`, then
current code, into otherwise identical pages. Both engines reproduce the failure
in **HTML with nested CSS** in both variants. The diagnostic records that the
historical module was actually served. This is separate from initialization;
no caret recovery or assertion change was introduced.

The three earlier narrow Chromium coarse-input failures remain retained. The
fresh pointer passes do not establish their cause or prove an intermittent native
issue fixed. Keyboard evidence and raw native-input failures stay separate.

`dist/reports/editor-initialization-verification.json` reconciles the exact planned
configuration set, results, candidates and process exits. Each `editor-init-*`
batch retains its observations and log; `editor-init-logs/jobs.json` retains exact
commands. The native regression is in `editor-initialization-regression`, the
legacy comparison in `editor-initialization-legacy-comparison`, and keyboard
baseline comparisons in `editor-caret-baseline-verified` and
`editor-caret-baseline-firefox`. Earlier pilot and diagnostic directories remain
unchanged. Syntax checks, the declarative architecture gate and `git diff --check`
also pass.

## Reproduction

```sh
yarn nx run cem-elements:build
node tools/cem-components/editor-initialization-regression.mjs
node tools/cem-components/editor-restoration-diagnostic.mjs \
  dist/reports/editor-initialization-legacy-comparison
node tools/cem-components/editor-caret-baseline-diagnostic.mjs \
  dist/reports/editor-caret-baseline-firefox --browser=firefox
yarn nx run cem-elements:test \
  packages/cem-components/src/components/cem-source-editor/cem-source-editor.stories.ts \
  packages/cem-elements/src/lib/plaintext-editor-capability.stories.ts
```

For each browser (`chromium`, `firefox`) and width (`1280`, `320`):

```sh
node tools/cem-components/target-spacing-probes.mjs \
  dist/reports/editor-init-pointer-$browser-$width \
  --editors --collect-failures --browser=$browser --widths=$width
node tools/cem-components/text-reflow-probes.mjs \
  dist/reports/editor-init-spacing-$browser-$width \
  cem-source-editor,cem-source-editor-gallery --spacing-interactions \
  --browser=$browser --width=$width
```

Registration remains **119/122 page compositions**. Browser emulation is separate
from physical-device, assistive-technology and supported-host WebKit acceptance.
Keep all prior raw failures and independent keyboard evidence; the initialization
repair does not establish a Chromium coarse-input fix or close MW-10.

## Follow-up

The [caret-traversal diagnosis](editor-caret-traversal-diagnosis.md) reproduces
reset/retention according to the next focus target's editability, including plain
native controls without CEM. The user approved retaining native semantics.
The [updated fixture](editor-native-selection-verification.md) now passes all
336 keyboard conditions with 10,416 control restorations, including the formerly
unrun 124. Historical failed runs remain intact. Review spacing owners next and
keep the earlier coarse-input issue separate. Workspace property/gallery and
index coverage follow these editor checks.
