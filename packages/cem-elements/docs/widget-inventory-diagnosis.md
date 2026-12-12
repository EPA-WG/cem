# Widget retirement inventory diagnosis

Verified 2026-12-11 at `c4d7b1b8`.

The retained `Widget Fresh Runtime Resume` and `Widget Fresh Runtime Refusals`
failures are accounted for by the resource-catalog inventory repair already
delivered in `258ef154`. Both stories now pass. The active checklist had retained
this separate widget entry after the same native defect was repaired and verified
for action/list recovery. No additional runtime change is needed.

## Cause and historical evidence

The original `4c6c5328` baseline logs in
`dist/reports/mw-06-tabs-2026-12-04/baseline-checkpoint.log` retain
`worker/retire` and `revoked/retire` failures with
`cem.runtime.retirement.native-refused: cem.runtime.inventory.incomplete`.
The adjacent `checkpoint.log` retains the failures with the MW-06 changes.

At that revision, the CEM-QL collector already appended the
[`resource-catalogs` entry](../../cem_ql/src/api/wasm/localization.rs), including
when its live count was zero. The
[`COMMAND_REGISTRIES` manifest](../../cem_ml/src/runtime_inventory.rs)
listed only 30 registries and omitted it. `collect_generation` requires an exact
base census before adding enrolled roots, so the extra registry caused the
reported refusal. This was a manifest mismatch, not evidence of a leaked widget
owner or retained selection.

Commit `258ef154` added the missing entry to the native and command-client
manifests and versioned catalog ownership with `NativeRegistry`. The manifest
now contains 31 entries. Live catalogs still block retirement, and catalog
mutations invalidate prior census evidence. The
[archived repair](../../../docs/archive/todo-completed-audit-and-acceptance-2026-12-06.md)
records the original failing Rust regression and subsequent action/list checks.
The historical manifest comparison and current native/WASM regressions support
the diagnosis independently of the passing widget rerun.

## Current verification

Fresh local evidence is in `dist/reports/widget-inventory-diagnosis-01/`:

| Check | Result | Evidence |
| --- | --- | --- |
| Original baseline, repair commit and current manifest comparison | Collector always includes catalogs; manifest changes from 30 to 31 entries | `manifest-history.json` |
| Existing native inventory and generation-retirement regressions | 11 passed | `native.log` |
| Real-WASM resource-catalog retirement | Passed: empty census, live blocking ownership, cleanup revisions, stale-census refusal and final disposal | `catalog-wasm.log` |
| Both widget stories, existing Chromium runner | 2 passed, 101 unrelated stories skipped; 2 worker/fallback positive scenarios and 8 refusal scenarios | `baseline.log` |
| Existing header/raw-evidence preservation audit | 183 retained files verified; historical startup limits remain open | `preservation.log` |
| Original MW-06 evidence preservation | SHA-256 recorded and rechecked for all 10 historical logs | `retained-sha256.json` |

Commands:

```sh
cargo test -p cem-ml --test runtime_inventory --test generation_retirement
NX_DAEMON=false yarn nx run cem_ql:test:resource-catalog-retirement
NX_DAEMON=false yarn nx run cem-elements:test --args='packages/cem-elements/src/lib/checkpoint-publication.stories.ts --testNamePattern=Widget.Fresh.Runtime'
node tools/cem-components/verify-wide-toolbar-adoption.mjs
```

The unchanged widget fixture checks two generation handoffs per positive path,
retained node identity, native dialog/input focus and selection, widget state,
no event replay, placement/source authority and revocation. The refusal scenarios
remain `revoked`, `source-change`, `source-bytes`, `authority-missing`,
`endpoint-change`, `late-source`, `late-revoked` and `late-widget`.

Only documentation changes in this diagnosis. No production styles, CEM REM
tokens, super-compact dimensions, tooltips, native editing behavior, inventory
gates, assertions or deadlines change. This bounded Chromium verification does
not establish new Firefox, physical-input or full-suite acceptance; raw failures
and separate keyboard/deliberate-touch evidence remain intact.

## Next work

Return to the open MW-10 classification ledger: collection prose/reference
links, picker links/time-option rows/native-thumb adjacency, then navigation
links and canonical tabs/tree rows. Preserve the separate super-compact paginator
spacing finding and stop before any canonical sizing/policy change. Reuse the
existing matrices; rerun only when new findings or changes justify it.
