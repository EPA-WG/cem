# Multiple-selection chooser: declarative contract assessment

Reviewed 2026-12-13, before typed capture and write-back. Single-value event
capture and single-value write-back were insufficient to synchronize two
multiple-selection controls. The [MV-08 paired chooser](selection-chooser-paired-verification.md)
now exercises the subsequent typed implementation in a separate section.
The [shared contract](../../../docs/cem-typed-multi-value-contract.md) and
[native verification report](../../cem-elements/docs/typed-multivalue-native-verification.md)
track implementation separately from this retained assessment.

## Existing contract and concrete findings

The [select contract](select-contract.md) already defines multiple-listbox
interaction, `selectedValues` / `setSelectedValues`, repeated native form entries,
and reset to authored defaults. The
[form event contract](../../cem-elements/README.md#form-associated-custom-control-event-values)
exposes a live **string** value to declarative event bindings. The
[shared select adapter](../../cem-elements/src/lib/choice-select-capability.ts)
reads authored `value` as one selected value; its array setter is a JavaScript
API. `selected` options establish defaults. Payload reconciliation preserves an
existing live selection rather than treating every changed default as a commit.

The isolated probe serves four variants of the current chooser in memory; it
never writes the shipped page. Each browser runs the same wide Light/fine-pointer
checks. The dense `super-compact` and alternate `normal` boundaries remain.

| Case | Observed in Chromium and Firefox | Conclusion |
| --- | --- | --- |
| Existing `$target.value` binding, both selects `multiple` | Dense toggling Grace produces `[ada, grace]`, while the alternate stays `[ada]`. The event slice and serialized target value are `ada`. A later single Grace selection synchronizes `[grace]` in both controls. | Scalar success does not establish multiple-selection synchronization. |
| `$target.selectedValues` capture, without scalar write-back | The host's live event-time API contains `[ada, grace]`; the parent slice is null and its serialized event target has no `selectedValues`. Editing the alternate to Grace leaves the dense selection `[ada, grace]`. | There is no admitted collection-valued event target binding. The probe does not introduce one. |
| Declaratively change selected defaults to Grace | Both live selections remain Ada. Native reset then selects Grace in both. No input/change events are emitted by the defaults update or reset. | Authored selected defaults are not a live selection setter. Using them for synchronization would change reset semantics. |
| Public API control, explicitly test-only | `setSelectedValues([grace, ada, blocked, ada])` normalizes to `[ada, grace]` and two native `person` form entries. Native Home/Space toggles Ada off. Setting `selectedValues=[]` empties the form entries; reset restores Ada. | Multi-selection already works locally; the missing part is declarative capture and write-back. API calls are evidence, not an application synchronization workaround. |

Native pointer input produces the existing host-owned input/change pair. Those
synthetic host events are recorded as such; the probe does not call them trusted
native events. It checks retained select/control identity, focus on the edited
listbox, native keyboard toggling and dialog return focus. Form observations use
real `FormData`, without a new submission transport or delimiter encoding.

## Evidence and verification

`tools/cem-components/selection-chooser-multiple-probe.mjs` records source hashes,
served variants, exact probe source, state/event/form observations, screenshots,
errors and independent process exits. New evidence lives under
`dist/reports/selection-chooser-multiple-01/`.

The completed `chromium-02` and `firefox-02` runs each contain four cases:

- Two `synchronization-gap-confirmed` outcomes: failed synchronization is retained
  explicitly, not reported as feature acceptance.
- One `defaults-are-not-live-selection-confirmed` outcome.
- One `public-api-control-passed` outcome.

Both processes exit 0 because the diagnostic assertions match the observed
limitations. **This is eight completed assessment cases, not eight passing
synchronization cases.** All 21 existing canonical select stories pass separately.

The initial Chromium/Firefox pilots retain a fixture inspection error: the probe
asked for a runtime snapshot of the declaration element instead of its produced
instance. The corrected runner locates the produced instance's data island and
uses `readInstanceSnapshot`, which does not allocate a render revision. These
pilot failures are retained; no production behavior or assertion was weakened.

All 1,984 earlier chooser/paint artifacts and the separate 543-file historical
manifest retain their hashes. Declarative verification passes (Nx cache); counts
and process exits are recorded in `verification.json`. There is no canonical control, runtime, CSS, density,
tooltip, native text selection, or shipped chooser change. The original raw
editing, form-ownership and historical process evidence remains separate.

## Decision and recommended next scope

The owner subsequently chose design and adopted the
[shared contract](../../../docs/cem-typed-multi-value-contract.md) on 2026-12-13.
The assessment established these constraints:

1. Preserve existing scalar `value` and input/change ordering. Capture the entire
   ordered selection without joining strings or losing empty/space/comma values.
2. Use the established typed CEM artifact/tree boundary for portable collection
   values. Do not add a browser JSON/array shortcut around native import or a
   component-local JavaScript synchronization listener.
3. Define explicit controlled-selection input independently from authored reset
   defaults, preserving native form entries, empty selection, disabled filtering,
   option order, focus, control identity and silent programmatic updates.
4. Specify same-value replay, rapid/bubbling event settlement, payload updates,
   reset, recovery/worker transport and disconnect behavior before implementation.
   Reuse existing selection/commit semantics; stop for any required policy change.

Only after that contract is approved and verified should the separate chooser
be extended and tested in both directions across themes and narrow profiles.
Repeating theme matrices now would not supply the missing contract. Physical
input/spoken accessibility, cross-control undo, canonical target findings and
independent style-gate findings remain separate acceptance work.

## Reproduction

Use new directories; existing evidence is never overwritten:

```sh
node tools/cem-components/observe-process.mjs <process-dir> node tools/cem-components/selection-chooser-multiple-probe.mjs <evidence-dir> chromium
node tools/cem-components/observe-process.mjs <process-dir> node tools/cem-components/selection-chooser-multiple-probe.mjs <evidence-dir> firefox
yarn nx run cem-elements:test packages/cem-components/src/components/cem-select/cem-select.stories.ts
yarn nx run @epa-wg/cem-components:verify-declarative
```

Modern Web Guidance's `forms` guide informed keyboard and form observations
("test keyboard-only navigation"). CEM's existing custom select contract and
REM/density policy govern this assessment; the guide's generic control-choice
and pixel target recommendations do not replace them.
