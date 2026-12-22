# Retaining the original Priority scalar revision across setup

The [320px trace](priority-first-high.md) found a revision 1 High
attribute that the original consumed after reverse focus at revision 3
Normal. Starting the edit trace cleared the evidence tying that value
to its owner render. No request stamp accompanied the value.

## Fixture boundary

With `--handoff-scalar`, the [fixture](../../../tools/cem-components/priority-late-chooser.mjs)
retains a single original value write only when the setup capture,
owner snapshot and applied attribute agree in order. It checks a
positive render token, the retained owner and dialog, the current
event source and revision, and the unstamped attribute still on the
original. Missing or ambiguous evidence leaves the guard unseeded.

The handoff imports no request receipt and replays no attribute writes.
The existing scalar guard decides at consumption using the current
capture, owner and live selection. Later writes replace the saved
origin. Reset clears it. The fixture changes no focus or scheduling
behavior.

## Recorded model comparison

The [browser check](../../../tools/cem-components/priority-scalar-handoff-check.mjs)
verifies the source digest and reconstructs Chromium touch row 0
through the saved model read in both Chromium and Firefox. It uses
the same disposable synchronization code as the request checks.
The repeated read and follow-up edits are controlled continuations.

* With the handoff off, both engines reproduced Normal changing to High.
* With it on, both declined the old High scalar twice without a model
  assignment. A fresh revision 4 High publication still applied.
  Newer original and dialog Low edits survived both stale reads.
* Each engine passed 30 enabled cases, including 15 invalid setup
  histories or bindings. The checks also covered reset, replaced
  evidence, current updates, pending and typed values, and requests.

## Live 320px comparison

All four runners exited 0. All 32 trusted Low clicks published one
input and change pair and reached revision 4. The original showed
Normal at launcher focus, reverse focus, pointerdown and click.
The 16 injected Low attempts included 14 rejections and two already
consumed repeats. All 32 High edits published once on reopening.

| Profile | Trials | Setup High retained | Reads using retained evidence |
| --- | ---: | ---: | ---: |
| Chromium mouse | 8 | 0 | 0 |
| Chromium emulated touch | 8 | 8 | 0 |
| Firefox mouse | 8 | 8 | 1 |
| Firefox emulated touch | 8 | 0 | 0 |

The 16 unseeded trials had no original value write during setup.
Firefox mouse row 2 consumed High at revision 2 while the owner held
Low and the original still held High. The live list had yet to adopt
Low, so the guard allowed the assignment and the value stayed High.
No live trial reproduced the saved post-focus read. Only the controlled
comparison demonstrates prevention at that boundary.

The strict reopening audit exits 1 for 18 accepted older High reads
after the new High click, two natural and 16 queued. All matched
revision 5. The earlier return, reopening and first High audits
reproduced byte for byte. All 110 prior manifest entries matched.

## Next check

Replay the saved High read at reverse focus in the disposable pointer
fixture with the handoff off and on. Compare trusted High clicks with
Low controls. Require matching setup provenance and distinguish a
silent repeat from an actual skipped assignment. Keep native navigation,
normal batching, both request guards and raw failures. Stop before
changing shared behavior. PS-02 remains blocked.

## Reproduction

Use the [dialog guard profiles](priority-dialog-guard.md#reproduction)
at baseline `48c5b27d`, width 320 only. Add `--handoff-scalar` and
keep each profile in a fresh directory. Retain all runner and audit
exit codes.

```bash
d=dist/reports/priority-scalar-handoff-01
s=dist/reports/priority-high-correction-01
node tools/cem-components/priority-scalar-handoff-check.mjs \
  dist/reports/priority-return-low-01/chromium-320-coarse/pointer-launch.json
node tools/cem-components/priority-return-low-report.mjs --handoff-scalar-320 \
  --guard-dialog-capture "$s"/run*coarse*chromium*1280/pointer-launch.json \
  "$s"/verified/run*coarse*chromium*320/pointer-launch.json "$d"/*/pointer-launch.json
node tools/cem-components/priority-low-reopen-report.mjs --handoff-scalar-320 \
  --correct-high-return --trace-high-return --guard-original-capture \
  --queue-high --replay-high=recorded "$d"/*/pointer-launch.json
```
