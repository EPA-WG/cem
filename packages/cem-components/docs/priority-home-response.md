# Delaying a Priority chooser response through Home

**The chooser still marked Low when Home arrived. The
newer Low edit survived in every delayed trial.** This fixture reproduces
the state recorded in the [Firefox setup investigation](priority-setup-trace.md)
under controlled timing. It cannot establish what caused the original
miss. PS-01 remains open.

## Matched comparison

Chromium 148.0.7778.96 and Firefox 150.0.2 each ran 24 reused-page
sequences per arm at 320px. Six sequences per profile changed Low to
High on the original before opening the chooser. The zero-based indices
were 1, 7, 9, 15, 17 and 23 in both arms. The remaining 72 sequences
received no response intervention.

| At the first Home key | Unheld | Held through keyup |
| --- | ---: | ---: |
| High live and High marked | 12 | 0 |
| High live and Low marked | 0 | 12 |
| One input, one change and one Low capture | 12 | 12 |
| Low live and marked at keyup and Escape | 12 | 12 |
| High published after Home | 0 | 0 |

All 12 delayed responses contained the seven High marker operations.
Home required zero local marker writes because the DOM still showed
Low. The unheld controls required five writes. In both arms Home advanced
the owner revision once. At release the current chooser token was two
higher than the held token in every delayed trial. No held token reached
publication. The newer Low response applied in each trial.

All four strict runners exited 1. Preserve both original failure labels
(`open selection` and `chooser selection 0`) on the same 12 delayed
trials. The closed chooser lagged at dense keyup in 96 sequences and
at page return in 39. All 192 launcher returns aligned and both lists
settled in all 96 sequences. No sampled exposure showed clipping.

## Timing and scope

The [fixture](../../../tools/cem-components/priority-home-response.mjs)
wraps the disposable page's worker submission. It leaves the completed
response intact. Both arms launch directly after the dense High key
without the first setup wait. Low starts retain that wait. For a changed
High, the second setup wait observes chooser response arrival, with
other instances and frame waits intact. The hold applies only after
native modal admission. The next task after trusted Home keyup releases
the response. Missing responses and missed releases have five-second
limits. A timeout or a pre-admission response cannot qualify.

The browser retains native focus, readiness, activation, key dispatch
and dismissal. List-only reveal, both request guards, scalar checks,
active markers and late patch protection remain enabled. The runtime
owns batching, token checks and publication. No production code changed.

Two earlier Firefox attempts remain separate. Holding before admission
blocked native readiness and the dialog visibility check timed out in
trial 1. A second timing comparison launched directly after Low starts
too. Six Low starts in each arm exposed a stale selection, in addition
to the six intended High holds. The final comparison restored the
ordinary Low setup wait. All raw results remain under
`dist/reports/priority-home-01/`.

## Reproduction

Use the [setup trace flags](priority-setup-trace.md#reproduction) at
revision `e1efb382` on reused 320px pages in Firefox and Chromium.
Run `--home-response=control` and `--home-response=hold` separately
with ordinary close. Keep the four files under distinct `paired-`
directories. Run the geometry, second-return and exposure reports
individually with `--keyup` for exposure. The controlled route changes
the wait sequence, so use the following audit in place of the natural
setup report.

```bash
node tools/cem-components/priority-home-report.mjs dist/reports/priority-home-01/paired-*/second-return.json
```

The [audit](../../../tools/cem-components/priority-home-report.mjs)
rejected ten altered samples. Earlier reports reproduced and all
6,177 retained files matched their hashes.

## Decision

Test a fixture-only marker update when the open chooser consumes a
verified current owner request. Require agreement on revision and live
value and refuse stale requests. Compare both response timings and
keep the newer Home edit protected. This would extend the current
local-key marker behavior to incoming requests, so approval is pending.
