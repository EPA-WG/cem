# Source-editor native selection acceptance

The approved fixture policy retains native contenteditable selection behavior.
The [caret-traversal diagnosis](editor-caret-traversal-diagnosis.md) showed that
entering another editor transfers the document selection, whereas entering a
non-editable preview leaves the original selection in place. The fixture now
distinguishes those focus destinations explicitly; it does not add shared caret
memory or change runtime, component, demo, tooltip or density behavior.

## Assertions

After native Tab or reverse-Tab leaves the original editor, the fixture records
the actual focused element and checks that focus moved. An editable destination
must own the document selection, with the original editor no longer owning it.
A non-editable destination must preserve the original editor's selection ownership.

On native return, the original editor must regain focus, visible focus and
selection ownership. Its source value, DOM markup and editing-node identity must
be unchanged. Across non-editable boundaries, the exact end caret is still
required. Across editable boundaries, the native returned caret must be collapsed
and within the source; its position is recorded without assuming per-editor memory.

The fixture then types `X` at that returned caret, checks the exact resulting
source and any bound mirror value, and removes it with native Backspace. It never
sets the selection to make this test pass. Earlier multiline literal editing,
long-line caret visibility, undo/redo, readonly/disabled/hidden states, bounded
layout and final source/style/geometry restoration checks remain active.

Each traversal record includes the destination, selection ownership on departure,
returned offsets, source length and successful native editing after return.
This separates a native selection transfer from unexpected caret loss across a
non-editable control, rather than exempting all blur/refocus sequences.

## Verification

Both 1280px Light/fine pilots pass six conditions each. Each engine records
27 non-editable round trips retaining offset 382 and three editor-to-editor
round trips returning natively to offset zero. Editing at the returned position
passes in both categories.

The full matrix passes **336 unique conditions**, including **112 super-compact**:
two pages × two browsers × two widths × two pointer profiles × seven theme/system-
scheme combinations × three densities. All four batches exit zero. This includes
the 124 configurations left unrun by the earlier wide failures.

| Evidence | Result |
| --- | ---: |
| Text-spacing/keyboard conditions | 336 passed |
| Control restorations | 10,416; 0 differences |
| Changed-state reflow observations | 6,888 |
| Native round trips with editing after return | 1,680 |
| Non-editable boundaries retaining exact end caret | 1,596 |
| Editor-to-editor boundaries with native collapsed caret | 84 |

All 84 editor-to-editor observations return at offset zero in the tested browsers;
the other 1,596 retain the exact end offset 382. The fixture records this behavior
without making zero a universal caret-memory contract. Source, editing DOM,
identity, focus visibility, selection ownership and typing checks pass throughout.

`dist/reports/editor-native-selection-verification.json` audits the exact planned
configuration set, ownership invariants, returned offsets and process exits.
Each `editor-selection-spacing-*` directory retains observations and a run log;
`editor-selection-logs/jobs.json` records the exact commands. The two wide pilot
directories retain their own observations and logs. Syntax checks and
`git diff --check` pass. No additional pointer or native-zoom matrix is claimed.

Earlier `editor-init-spacing-*-1280` failures, historical/current-module comparisons,
and native caret diagnostics remain unchanged. Their former end-caret expectation
is superseded explicitly; those executions are not relabeled as passes. Diagnostic
tools that import the shared interaction helper now use the approved expectations;
the original reports describe the fixture at `cc830711` and earlier revisions.
The prior pointer matrix remains independent: 336 passes do not resolve the three
retained narrow Chromium coarse-input pilot failures.

## Reproduction

For each browser (`chromium`, `firefox`) and width (`1280`, `320`):

```sh
node tools/cem-components/text-reflow-probes.mjs \
  dist/reports/editor-selection-spacing-$browser-$width \
  cem-source-editor,cem-source-editor-gallery --spacing-interactions \
  --browser=$browser --width=$width
```

This is text-spacing/keyboard evidence, not another pointer, native-zoom,
physical-device, assistive-technology or WebKit run. Dedicated page registration
remains 119/122. Keep the remaining source-editor spacing inventory and earlier
coarse-input diagnosis separate from keyboard acceptance.

## Follow-up

The [spacing ownership review](editor-spacing-ownership-review.md) now classifies
all 1,400 initial and 15,064 changed-state pointer candidates. Next apply the
reviewed demo property/option/link wrappers and verify geometry and both matrices,
keeping prose links, canonical controls and earlier coarse-input failures separate.
Workspace property/gallery and playground-index checks follow; MW-10 remains open.
