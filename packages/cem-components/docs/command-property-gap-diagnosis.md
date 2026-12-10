# Command-property demo gap diagnosis

The first implementation of the [ownership review](command-property-spacing-ownership-review.md)
uses the existing group gap and utility-link wrapping. The group gap remains
insufficient for the super-compact Add item / Play preview pair in both engines:
the 24px-circle clearance is about -7.10px in Chromium and -5.29px in Firefox.
The assertions remain strict. Raw logs and partial reports are retained under
`command-gap-{geometry,pointer,spacing}-*`; interrupted interaction batches have
explicit interruption records and are not acceptance matrices.

A temporary **24px minimum gap** on the action dimension icon row and the outer/
RTL Content alignment grids clears all **504 geometry conditions**: both engines,
both widths and input profiles, seven theme/system pairs and all densities.
Both browser processes exit 0. No target-spacing candidates remain. The two
utility rows use the ordinary shared `demo-link-group` rule.

All **35,784 compared target widths/heights**, including **11,928 super-compact
observations**, match the original full matrix. Utility-link dimensions are
excluded because their wrapping intentionally changes; all other target identity,
order and dimensions are compared. Positions are not invariants of a gap repair.
Evidence: `dist/reports/command-gap-diagnostic24-{chromium,firefox}` and
`command-gap-diagnostic24-preservation.json`.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/command-gap-diagnostic24-BROWSER --command-properties --geometry-only --command-demo-gap=24 --browser=BROWSER
```

The diagnostic flag is restricted to command-property geometry mode and records
its value in every observation. It adds a temporary stylesheet; it does not
change canonical tokens, controls or tooltip behavior. The explicit super-compact
zero floor remains unchanged. A larger relationship token is not automatically a
substitute: relationship semantics must stay consistent, and compact/native modes
can reduce those gaps too.

**Owner decision:** adopt the demo-only 24px minimum on those three containers.
The implementation uses the shared opt-in `demo-target-spacing` class. Final
geometry and focused pointer/text-spacing checks use fresh directories without
the diagnostic override; outcomes are in the [repair evaluation](command-property-gap-repair.md). Geometry alone does not establish
interaction acceptance. Preserve the earlier 21 Chromium coarse-input restoration
failures, all earlier raw failures and independent keyboard evidence.
