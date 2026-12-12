# Before-render error publication diagnosis

Diagnosed against `359e4cb8` on 2026-12-11. No runtime, capability or component
behavior changed. The original choice payload validation still fails closed;
error observability is inconsistent across waiter timing and stylesheet setup.

## Reproduction and evidence

`tests/before-render-publication.mjs` serves the built runtime in isolated browser
contexts and creates a `choice-select` declaration without its required payload
vocabulary. It captures the initial attempt, an explicit slice-update retry,
early and late settlement calls, instance/declaration diagnostics, browser errors
and unhandled rejections. A valid declaration with the required payload contract
must render its control in the same runtime.

The complete run covers 16 conditions: Chromium 148.0.7778.96 and Firefox 150.0.2,
worker and owned fallback configuration, retained stylesheets enabled/disabled,
and an early or delayed first waiter. Delayed observations use 100ms; this is a
bounded diagnostic window, not a proposed timing repair. Both engines and both
processing configurations have the same results. The hook runs before processing
dispatch, so this is not evidence of a WASM/worker rendering defect.

| Retained CSS | First waiter | Initial attempt | Slice-update retry | Subsequent waiter |
| --- | --- | --- | --- | --- |
| Disabled | Early | Rejects with `cem.choice.payload_contract` | Rejects with the same error | Resolves, no diagnostic |
| Disabled | Late | Resolves, no diagnostic | Resolves, no diagnostic | Resolves, no diagnostic |
| Enabled | Early | Resolves, no diagnostic | Rejects with `cem.choice.payload_contract` | Resolves, no diagnostic |
| Enabled | Late | Resolves, no diagnostic | Resolves, no diagnostic | Resolves, no diagnostic |

All failed initial/update attempts retain zero rendered controls. All 16 valid
controls render normally. Instance and declaration diagnostics remain empty.
Twelve unhandled-rejection events are captured in the late-waiter conditions.
The script records these errors without suppressing them. Completion of the
capture is not an acceptance pass for error publication.

Reports:

- `dist/reports/before-render-publication-02/observations.json`: complete capture.
- `observability-regression.log` in that directory: expected failing assertion
  for missing `beforeRender` diagnostics. The regression also requires consistent
  early/late outcomes and no unhandled rejection, without choosing resolve versus
  reject before the policy decision.
- `existing-render-diagnostics.log`: the existing
  `Render Failure Diagnostics Are Exposed` story passes (one selected story).
- `dist/reports/before-render-publication-01/`: retained partial first capture
  and runner log. Its test HTTP server wrote response headers before a failed
  read, then tried to send a 404. The server fixture was corrected; that run is
  not counted as a completed matrix.

Reproduce with a fresh output directory after building `cem-elements`:

```sh
node packages/cem-elements/tests/before-render-publication.mjs dist/reports/before-render-publication-new
node packages/cem-elements/tests/before-render-publication.mjs dist/reports/before-render-publication-new --assert-observable-report
```

For the eventual fix, add `--assert-observable` to a fresh capture to apply the
regression assertions immediately. `--assert-observable-report` only reads an
existing capture and does not overwrite it.

## Cause in the shared runtime

In `src/lib/cem-elements.ts`:

1. `renderInstance` stores the queued/admitted promise so an early
   `whenRenderSettled` caller can await it.
2. The scheduled task removes the queue entry and replaces `renderSettled` with
   `Promise.resolve()` before calling `performRender`.
3. `compiled.behavior.beforeRender` throws before any processing/render promise
   is installed. The queue catch rejects the original pending promise but does
   not retain that failure in `renderSettled` or call `recordDiagnostics`.
   Later callers therefore see the placeholder resolved promise.
4. With retained CSS, the initial stylesheet continuation schedules a new render
   and awaits its promise. The resulting capability rejection reaches the
   stylesheet catch, whose old-token check treats it as superseded and returns.
   This explains the additional initial-resolution path with no diagnostic.

The hook is outside the catches that report ordinary render failures. By
comparison, `renderViaProcessingHost` records an error diagnostic and returns
`false`; the existing malformed-render story awaits settlement and then inspects
`diagnosticsFor`. That established behavior supports treating settlement as
completion, not proof of successful rendering.

## Decision before implementation

Recommended: record a render error diagnostic for the current failed attempt,
retain the original capability error code/message as diagnostic evidence, and
resolve settlement consistently after reporting it. This matches the established
render-failure convention. The alternative is to record the diagnostic and
retain a rejection for both early and late callers; that would introduce a
specific rejecting settlement contract for this failure path.

The user has been asked to choose. No failure policy has been implemented or
assertion relaxed. After the decision, use the captured regression to implement
the shared boundary and cover replacement/recovery attempts, stale/disconnected
work and diagnostic attribution without changing task batching, fail-closed
payload validation, native selection or component appearance.

Canonical CEM sizes, super-compact metrics and supplemental tooltips are
unchanged. Earlier storage/checkpoint/header failures remain independent; this
diagnosis does not close broader runtime inventory or physical-input acceptance.
