# Immediate active-list markers in the Priority fixture

**Isolated keyboard experiment. PS-01 remains open and PS-02 stays
blocked.** The [exposure review](priority-ps01-review.md) found the
previous ARIA selection and outline on the focused original at Tab and
inside the reopened chooser at Escape and after cancellation.

## Change under test

The [fixture](../../../tools/cem-components/priority-marker-trace.mjs)
observes a trusted Home or End inside the retained, focused Priority
listbox. After the real local slice setter returns, while the same key
is still being dispatched, it verifies the modal route, option identities,
live value, index and selected values. It updates only the active list's
ARIA selection, active markers and active descendant before input and
change. Silent setters and queued model synchronization take the ordinary
path. No setter, render, focus move, scroll or event is added by the hook.

The [audit](../../../tools/cem-components/priority-marker-report.mjs)
matches each local write to the key, setter and retained rows. It replays
the observed mutations independently of worker operations and checks
the selection at input and change. Repeats must stay silent. The existing
request and scalar guards, post-publication corrections, pre-key patch
protection, cancellation, list-only reveal and ordinary batching remain
enabled. Shipped selection, native defaults, sizing and tooltips are
unchanged.

## Main comparison

The main run repeated the [guarded keyboard route](priority-chooser-repeat.md)
in Chromium 148 and Firefox 150, with reused pages at 320 and 1280 CSS px
and fresh pages at 320. The preceding run is a historical comparison.
These are separate timing samples. The table counts stale ARIA selections,
with computed outline agreement also checked where recorded.

| Boundary | Prior timing | Immediate markers |
| --- | ---: | ---: |
| Original at Tab | 240/240 | 0/240 |
| Original at launcher Enter | 240/240 | 0/240 |
| First Escape after chooser change | 120/120 | 0/120 |
| Next option key after veto of a changed choice | 48/48 | 0/48 |
| Second Escape in those same trials | 48/48 | 0/48 |
| Final dense keyup after change | 120/120 | 0/120 |
| Final dense keyup after repeat | 0/120 | 1/120 |

The hook made 3,600 attribute writes across 720 changes. All 432 repeats
made zero marker writes. All 480 native returns and 192 vetoes retained
their routes. The pre-key guard protected 15 older patches. Both lists
agreed after settlement in 240/240 trials. These DOM and style samples
do not establish actual painted frames or spoken output.

### Remaining failures

- Four older Chromium patches replaced the correct original markers after
  a silent repeat. The pre-key guard expires at keydown. Reused 1280 trial
  13 rolled back before keyup. Reused 1280 trial 12 and 320 trials 5 and
  20 rolled back after keyup. All recovered without another edit. The
  timing samples cannot establish whether the hook affected frequency.
- The initial chooser showed Normal while Low was live in fresh Chromium
  320 trial 18, before the first recorded local commit. High was clipped
  by 2 CSS px at 26 initial keys. Firefox 1280 veto trial 0 also clipped
  High at Escape, the retry key and the second Escape.
- All 14 strict profiles, including the consecutive runs below, retained
  the closed-selection failure in all 24 trials each. All exited 1.
  At the first page sample, the closed chooser lagged in 102 main trials
  versus 53 previously. In 20 of the 102 its live selection also lagged.
  The focused original was current. Keep hidden lag separate from
  exposed failures and from the unresolved rapid-launch race.

## Consecutive chooser keys

In a separate 320 CSS px comparison, Chromium and Firefox each ran
24 reused-page sequences per arm. Starting at Low or High, three
successive keys alternated endpoints without a wait. The usual page
wait followed the third choice. Both arms used the guarded return route.

| At the next key | Previous outline and ARIA selection with ordinary timing | With immediate markers |
| --- | ---: | ---: |
| Second chooser key | 48/48 | 0/48 |
| Third chooser key | 0/48 | 0/48 |

At the third key the intended option was the starting option. Agreement
there alone cannot prove the middle change was shown. Both arms delivered
the edits. High was clipped by 2 CSS px at the second key in two trials
per arm. This experiment covers Home and End only.

## Reproduction

Use the [keyboard commands](priority-dense-live.md#reproduction) with
revision `419ebbcc`, a new directory and the `on` arm. Add
`--trace-dense-markers --correct-dense-markers --protect-late-markers --correct-repeat-markers`
and `--active-markers`. For each consecutive-key arm use its own directory,
only ordinary reused pages at 320, and add `--rapid-endpoints`. Omit
`--active-markers` for the consecutive control. Retain every strict exit.
Run the two reports separately per directory, including the preceding
`priority-chooser-repeat-01` baseline for comparison.

```bash
node tools/cem-components/priority-second-return-report.mjs "$out"/*/second-return.json
node tools/cem-components/priority-exposure-report.mjs --keyup "$out"/*/second-return.json
```

The recorded local directory `dist/reports/priority-active-01/` groups the
main profiles under `reuse-`, `veto-` and `fresh-`, with `control-` and
`burst-` for consecutive trials. The audit rejected 15 altered traces or
configurations. Earlier comparisons reproduced and 5,773 retained files
matched their hashes.

## Decision before extending protection

Test whether a verified silent repeat can retain protection against the
specific older patch until the current publication. Invalidate on a newer
edit, replacement or loss of ownership. Check the same recorded patches
with protection off and on before live keyboard trials. This would extend
the current keydown cutoff and needs a separate decision. Keep clipping
and the [rapid-delivery stop](../../../docs/cem-paired-selection-contract.md#scheduling-constraint)
open independently.
