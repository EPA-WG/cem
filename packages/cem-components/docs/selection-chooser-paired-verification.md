# Paired multiple selection (MV-08)

The [attendee prototype](../prototypes/selection-chooser.html) adds an independent
multiple-selection example alongside the original person and time examples.
Both lists and the submitted entries converge to the latest complete selection.
**Rapidly switching lists can lose a toggle.** A newly opened list can still
show the previous state when the next change occurs. The approved
[typed contract](../../../docs/cem-typed-multi-value-contract.md) publishes a
complete selection for each change. It cannot reconstruct edits from another
list that were absent from that selection.

## Ownership and replay

- The dense `cem-select` is the only named participant in the attendee form.
  The normal-density list lives in a sibling native modal. Reset and submit
  use external form association. The other two forms are unchanged.
- Both multiple listboxes publish `$target.selectedValues` on change and
  consume the same typed `selected-values` reference. Their empty initial
  selection matches the form's explicit empty reset binding. A completed reset
  replays that default on both controls. A canceled reset leaves both alone.
- The owner uses the bound control's `currentTarget.name` to send the change
  revision as `value-request` only to the peer. This matters when a burst ends
  at the starting selection. Without replay, a peer edited halfway through
  the burst can retain that intermediate edit. The source keeps ordinary echo
  handling, including its keyboard anchor. The demo adds no JavaScript listener,
  timer, new selection policy or shared projection change.
- A single declarative owner uses the existing `native-surface` capability.
  This keeps both typed inputs on the same render plan and retains the open
  dialog and listbox nodes during updates. Earlier projection through a
  nested dialog slot lost the typed attribute, and a plain dialog could lose
  its open state on rerender. The failed pilots remain separate evidence.
- The original super-compact controls keep their zero coupling minimum and
  list-row sizing. The alternate uses the inherited normal boundary, including
  the `3rem` coupling minimum and `0.5rem` guard. This example changes no
  canonical dimensions, supplemental tooltips or native text selection.

## Browser evidence

The [paired checks](../../../tools/cem-components/selection-chooser-paired.mjs)
run through the [chooser probe](../../../tools/cem-components/selection-chooser-probe.mjs).
Each browser covers Light, Dark and Contrast Light at 320 and 1280 CSS pixels,
with fine and emulated coarse input and text-spacing overrides off and on.
Four additional profiles use emulated forced colors at 320 CSS pixels with
fine input in Light and Dark, with and without spacing overrides.

| Final run | Profiles passing convergence | State checks | Native GET receipts | Layout samples | Normal target samples |
| --- | ---: | ---: | ---: | ---: | ---: |
| Chromium 148.0.7778.96 | 28/28 | 812 | 84 | 84 | 336 |
| Firefox 150.0.2 | 28/28 | 812 | 84 | 84 | 336 |

Each profile verifies both edit directions, keyboard clearing and reselection,
real pointer hits on disabled rows, retained nodes, accessible listbox and
dialog names, the active row after pointer edits, focus on edit and return
after Done and Escape. The probe checks peer replay on changes, both tokens
on reset and unchanged tokens and revision on cancellation. Edits emit one
input/change pair on the source. Three native GET receipts check repeated
entries in option order, an empty query and a singleton. FormData, rendered
selected rows and both controls are compared after settlement. Closed, open
and final layouts are checked for overflow, clipped text and text edges.
Normal target samples include the original person and time actions. All
six attendee targets were present in each profile. The original person
and time declarations match the pre-change source byte for byte. Four wide
base profiles and two draft comparisons against the retained original
geometry passed before the final attendee-only instruction was added.

### Rapid changes

Real mouse clicks or taps alternate between the dense, larger and dense list,
with no explicit settlement wait between them. The probe records pointer hits,
input/change events, the three complete selections and publication revisions.
It compares both settled lists and the form to the final change. A separate
`--require-cumulative` assertion asks whether all three toggles carried through.

| Action | Cumulative intent | Observed in both strict wide runs |
| --- | --- | --- |
| Dense Ada | Ada | Ada |
| Larger Grace | Ada and Grace | Grace |
| Dense Ada | Grace | Empty |

Both strict runs failed and remain recorded. All 56 final profiles observed
the same sequence shown above. The earlier runs also include variants where
Grace was added to Ada but the dense list still missed Grace on the last
toggle. Neither a successful final
publication nor a settled keyboard sequence closes this finding. Separately,
four synthetic same-task bursts per profile cover both starting routes and
both a two-entry and an empty final selection. The test driver deliberately
addresses the closed list here. These checks isolate capture and replay order
from the timing of browser input.

## Credential checkpoint guards

The [original empty-field refusal](../../cem-elements/docs/typed-selection-checkpoint-verification.md#separate-empty-credential-failure)
came from the shared form provider's generated label association. The provider
and checkpoint guard now use the same ID construction. The only additional
slice allowed is `formControlId` equal to the current runtime instance ID plus
`-control`. Omission remains compatible. Explicit undefined, null, empty,
non-string, altered and foreign IDs are refused, as are unknown slices.

The [checkpoint story](../../cem-elements/src/lib/checkpoint-publication.stories.ts)
covers the real password field, raw password and autocomplete controls, including
one-time codes, on worker and fallback. It checks invalidation after silent
writes, refusal with entered values, nonempty defaults, custom validity, stale
event or bound data, and capture after explicit clearing. The guard cases use
the actual provider snapshot. A separate direct browser diagnostic replaced
only the stored ID with a foreign ID, observed refusal, restored the original
and verified capture on each path. This diagnostic passed both with the
edited browser sources and again with the rebuilt package. No credential is
cleared by recovery.

## Runtime and preservation checks

The optimized CEM-QL and CEM-ML modules measure 24,760,792 and 26,050,764
bytes respectively, below the unchanged 26,214,400-byte limit. Starting the
first type check during the native builds launched duplicate prerequisites
that removed temporary output directories. The duplicate work was stopped.
The markup optimizer completed after its directory was restored. The initial
query optimizer failed to write its result. Its isolated rebuild passed.
The original failure and interrupted type check remain in `wasm-build` and
`typecheck`.

The runtime build and sequential type check passed. The full chooser matrices
used the preceding packaged runtime. The rebuilt package has the same CEM-QL
WASM hash and passed four additional wide paired profiles. All eight targeted
checkpoint stories passed, with 98 others filtered out. All 57 selection,
capture, batching, form-event and canonical select regressions passed. The uncached declarative
check passed for all 59 components. Hash checks cover 2,286 prior evidence
files, 543 historical inputs and 233 unrelated working files. The shared todo
changes are reviewed separately.

## Reproduction and limits

Run these commands from the repository root after building the runtime,
theme and component styles. Repeat with `browser=firefox`. The draft comparison
uses the retained pre-repair geometry and needs that local evidence. The last
command intentionally retains the stronger failing assertion.

```sh
browser=chromium
out=$(mktemp -d)
node tools/cem-components/selection-chooser-probe.mjs "$out/matrix" "$browser" --paired --matrix
node tools/cem-components/selection-chooser-probe.mjs "$out/base" "$browser"
node tools/cem-components/selection-chooser-state-probe.mjs "$out/draft" "$browser" --case=drafts --baseline="dist/reports/selection-chooser-states-01/matrix-$browser"
node tools/cem-components/selection-chooser-probe.mjs "$out/strict" "$browser" --paired --require-cumulative
```

The local evidence root is `dist/reports/typed-multivalue-chooser-01/`.
The `final-*` runs include the exact page and probe sources. Both child
processes exited successfully. `summary.json` records the counts and event
sequences. The first `matrix-01-*` profiles and `anchor-*` runs predate the
final instruction and are excluded from the counts.
Keep `composition-pilot`, `native-dialog-*`, `rapid-*`, `same-set-*`,
`replay-*`, `guarded-replay-*` and `intent-*` separate from passing runs.
The historical [scalar assessment](selection-chooser-multiple-assessment.md)
describes the pre-implementation behavior.

The prototype does not establish an equivalent-control exception for the
[canonical selection rows](canonical-selection-row-decision.md). Actual
deployment, physical touch, spoken feedback, supported-host WebKit and
native editing remain separate acceptance work.
