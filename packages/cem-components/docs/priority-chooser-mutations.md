# Why ten Priority presses missed the reopened chooser

**All ten presses arrived while the native dialog was still waiting for
the retained chooser.** Its live value, selected values, selected row,
active row and active descendant already agreed with the owner in all
ten traces. Six presses reached the original list and four reached the
launcher. The chooser was still closed. Selection agreement alone cannot
make the next press reach it.

This investigation uses the [scalar revision experiment](priority-scalar-revision.md).
It keeps the guard, normal event batching, queued pair updates, native
readiness checks, dense original, native selection and supplemental
tooltips unchanged. All failures remain open. PS-02 is still blocked.

## The ten original traces

The [offline report](../../../tools/cem-components/priority-chooser-mutation-report.mjs)
matches the second preparation's child wait, request, processing span,
completion and seventh pointerdown (the fourth edit). All ten retained
the same request through settlement. Four presses preceded processing
submission and six arrived while the submission promise was pending.
“Left” measures time from the missed press until the child wait resolved.
It provides no safe input delay.

| Schedule and row | Request | Host mutations | At press | Wait (ms) | Left (ms) | Press reached |
| --- | ---: | --- | --- | ---: | ---: | --- |
| Late 18 | 1442 | Metadata | Before submission | 108.6 | 87.8 | Original |
| Return 4 | 231 | Value + metadata | Processing | 17.4 | 5.9 | Launcher |
| Return 6 | 363 | Metadata | Before submission | 115.0 | 90.8 | Launcher |
| Joined 7 | 429 | Metadata | Processing | 138.4 | 105.4 | Original |
| Joined 9 | 544 | Value + metadata | Processing | 96.1 | 54.4 | Original |
| Return 10 | 604 | Metadata | Before submission | 97.0 | 90.1 | Launcher |
| Joined 11 | 678 | Metadata | Before submission | 146.5 | 140.2 | Original |
| Joined 21 | 1323 | Value + metadata | Processing | 40.4 | 29.5 | Original |
| Joined 23 | 1440 | Metadata | Processing | 43.8 | 17.7 | Original |
| Return 24 | 1498 | Metadata | Processing | 55.8 | 43.1 | Launcher |

- **Seven metadata-only requests.** Immediately before each request, the
  fixture rejected a Normal write because the owner was already Low.
  The chooser's attribute and last consumed scalar both remained High.
  The revision check ignored the stale High read. Both projection
  metadata writes still reached the mutation observer.
- **Three requests included an accepted Normal write.** Requests 231 and
  1323 advanced the chooser's last consumed scalar from High to Normal.
  For 544, Low had superseded Normal before the read. The scalar guard
  retained the previous High receipt.
- All ten processing results listed 16 attribute operations. In nine,
  the guard rejected a stale active descendant, two selected markers
  and two active markers between processing and render completion.
  Request 231 had no such rejections. Operation names alone cannot
  establish which final DOM values changed.

## New measurements

The [additional hooks](../../../tools/cem-components/priority-chooser-mutations.mjs)
observe the real writes, compare the option payload with the initial
retained fixture, and compare slices immediately before synchronization
with the render snapshot. They separately compare the DOM before the
synchronous patch, after the patch and after the render hook. This keeps
an intervening user edit out of the patch comparison. These observations
come from fresh runs. The original ten recordings lack these snapshots.

Chromium at 320 CSS pixels with touch emulation passed 23/24 early and
late sequences and 17/24 joined and return sequences. The eight misses
split evenly between metadata-only and value-bearing requests. Seven
missed both pointerdown and click. Late row 22 missed pointerdown but
delivered the click after the chooser opened. It retains its failure.

| Recorded chooser work | Metadata only | Value + metadata |
| --- | ---: | ---: |
| Applied renders | 5 | 99 |
| Same option payload and unchanged model slices | 5 | 99 |
| Advanced the consumed authored value | 0 | 95 |
| Temporarily removed and restored row-count style | 2 | 93 |
| Same final output apart from render markers | 5 | 99 |

In all 104 renders the comparison retained node identity, text, live
value, focus and non-metadata attributes. In 95, the patch removed
`--_cem-choice-visible-rows: 3` and the select's render hook restored it.
Seven descendant revision markers changed in each of those renders.
These are DOM observations. They do not prove identical intermediate
paint, stylesheet work or checkpoint state.

The [projection code](../../cem-elements/src/lib/projection.ts)
in `updateNodeRenderMetadata` rewrote the identical
`data-cem-template-artifact-id` and advanced `data-cem-data-revision`
in every measured batch. All five metadata-only batches immediately
followed a rejected value write. The [runtime](../../cem-elements/src/lib/cem-elements.ts)
treats mutations on the host itself as invalidating in
`mutationInvalidatesInstance`. Both markers can appear in host attributes
and dataset snapshots. A blanket exclusion could change other declarations.

As a positive control, a genuine label change changed the final text in
all four Chromium and Firefox Light and forced-color samples. The launcher
stayed busy and focused while the update was held. Native opening waited
for settlement. Payload and slice equality alone would miss this change.

## Recommended next experiment

Test a fixture-only exception for an otherwise unchanged retained Priority
chooser when a stale value write was rejected and the only remaining
records are the two projection markers. Keep the markers themselves,
queued pair update and native wait. Check that changed labels, changed
payloads, accepted value writes and unrelated controls still render.
Treat value-bearing work separately because it can advance the consumed
scalar. Stop before changing shared invalidation or readiness policy.

## Reproduction

With built dependencies, run in new directories. Timing runs save all
rows before returning a nonzero status on failures.

```sh
out=$(mktemp -d)
probe=tools/cem-components/priority-chooser-probe.mjs
report=tools/cem-components/priority-chooser-mutation-report.mjs
old=dist/reports/priority-scalar-revision-01
node "$report" "$old/matched-chromium-dense-order-guard/ps01.json" "$old/join-check-chromium-dense-joined-guard/ps01.json"
for mode in dense-order dense-joined
do
  node "$probe" "$out/$mode" chromium 320 coarse d93dfef4 --ps01="$mode" --scalar=guard --trace-chooser
done
node "$report" "$out/dense-order/ps01.json" "$out/dense-joined/ps01.json"
for browser in chromium firefox
do
  node "$probe" "$out/$browser" "$browser" 320 fine d93dfef4 --ps01=selection-views --scalar=guard --trace-chooser
done
```

Local evidence is under `dist/reports/priority-chooser-mutations-01/`.
The comparison uses `capture-*` runs and `misses.jsonl`. The pilot predates
the render-hook comparison and stays separate. Replay matched 72 new
timing verdicts including the pilot and 3,780 earlier ones. All 73 focused
regression tests passed. Nx flagged the cached `@epa-wg/cem-ml:build` and
`cem_ql:build:wasm` prerequisites as flaky.
