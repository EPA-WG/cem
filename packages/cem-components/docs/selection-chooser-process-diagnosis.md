# Chooser runner process diagnosis

Date: 2026-12-12. This follow-up concerns the execution boundary only. The chooser,
canonical controls, density tokens, native selection and supplemental tooltips are
unchanged. All earlier raw reports remain intact.

## What the old evidence establishes

The initial Chromium run and calibrated Chromium-04/Firefox-03 runs reported tool
status 143. The latter two retained all 26 assertion passes and the final
`Fixture teardown complete` message, but their surrounding shells did not write
an exit-status file. Those messages establish completed application checks and
teardown calls. They do not identify which process terminated, its exit signal,
or the sender of a signal.

The focused observer regressions distinguish a numeric exit 143 from a child
terminated by `SIGTERM`: both yield CLI status 143, but the child-process records
have different `code`/`signal` pairs. Another controlled regression exits the
inner program successfully and then terminates its shell with `SIGTERM`. That
reproduces the successful-child/missing-shell-completion evidence gap. It is an
illustration of why the historical logs are insufficient, not proof that this
was their cause.

The installed Playwright launcher puts browser children in separate process
groups and removes its parent signal handlers after browser cleanup. No change
to that dependency, browser cleanup or signal handling is justified by the
retained logs alone.

## Independent process observation

[observe-process.mjs](../../../tools/cem-components/observe-process.mjs) launches a
command without a shell, writes stdout/stderr to a fresh evidence directory and
records child `exit` and `close` events independently in `process.json`. The CLI
returns the child's numeric status, maps signal termination to the conventional
128-plus-signal status and returns 1 for a launch error. The report preserves the
actual signal separately. An existing evidence directory is refused.

The observer does not retry, force success, suppress signals or detach the child.
If the observer itself is killed, its incomplete record stays incomplete; a
teardown log is never substituted for a recorded exit. It is test tooling, not a
runtime or application dependency.

[Focused regressions](../../../tools/cem-components/observe-process.test.mjs)
cover success, numeric failure, numeric 143, actual `SIGTERM`, launch failure,
log capture, the successful-child/terminated-shell case and refusal to overwrite
an earlier report. The signal and shell cases run on the POSIX host used here.

## Verification

The process investigation uses a fresh evidence root:
`dist/reports/selection-chooser-exit-01/`. Nested observers record the chooser
child and its surrounding Bash shell separately. A diagnostic-only Node preload
records natural `beforeExit`/`exit` events and active resources; its sampling timer
is unreferenced and cannot keep Node alive. No browser assertion or interaction
timing changes.

A two-state Chromium smoke run records child exit 0, shell exit 0 and tool exit 0,
with no active resources at natural exit. It is separate from the full matrix.

Both full interaction matrices complete with independent clean exits:

| Browser | States | Chooser exit | Shell exit | Tool exit | Natural-exit resources |
| --- | --- | --- | --- | --- | --- |
| Chromium 148.0.7778.96 | 26 | 0, no signal | 0, no signal | 0 | None |
| Firefox 150.0.2 | 26 | 0, no signal | 0, no signal | 0 | None |

The chooser children finish in about 136 and 249 seconds respectively. All 52
states retain the existing ten interaction assertions, including dense geometry,
native selection/undo on unchanged dismissal and 104 native GET submissions.
The 1,248 normal-target samples retain canonical zone/guard geometry. The earlier
16 layout states are not rerun or added to this process-check total.

The interruption and a resource leak do not reproduce in these runs. This
verifies current process completion, not the historical cause. The observer
repairs the evidence gap for future runs; there is no demonstrated chooser,
Playwright or runtime defect to patch.

`verification.json` audits all states, child/shell exit records and natural-exit
resources; `tool-outcomes.json` records the separately returned tool statuses.
All 187 earlier chooser artifacts and 543 historical input hashes match their
retention manifests. Earlier interruption/failure files are not rewritten. The
observer regression log is retained alongside the browser evidence.

## Next work and limits

The historical 143 outcomes remain unattributed; the affected process and any
signal sender were not recorded. Preserve them and use the observer if the symptom recurs. Do not repeat
completed matrices solely to manufacture an explanation for an old status.

Continue with focused root-theme activation/canvas and forced-colors selected-label
painting diagnosis from the [prototype report](selection-chooser-prototype.md).
Then extend readonly/disabled and custom-option cases. None of this process
verification establishes a target-size exception, readable paint, physical-device
acceptance or native undo after cross-control replacement.

## Reproduction

```sh
node --test tools/cem-components/observe-process.test.mjs
node tools/cem-components/observe-process.mjs dist/reports/chooser-process-new node tools/cem-components/selection-chooser-probe.mjs dist/reports/chooser-run-new chromium --matrix
```

Use fresh output directories and run Firefox separately. Read the child's
`process.json` alongside the outer execution result. Keep any nonzero outer
result even when the child record is successful.
