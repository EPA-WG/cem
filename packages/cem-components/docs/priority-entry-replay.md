# Priority entry reconciliation with queued dense replay

**Reconciliation fixed the initial choice in this fixture. It did not
keep subsequent edits synchronized.** Both browsers applied older requests
after newer changes. Chooser selection markers also remained stale in
runs where no request was written. The production scheduling decision
remains [open](../../../docs/cem-paired-selection-contract.md#scheduling-constraint).

## Comparison

Chromium 148.0.7778.96 and Firefox 150.0.2 ran at 320 and 1280 CSS
pixels wide, 900 high, Light with reduced motion. The original stays
super-compact and the chooser uses normal density. Reused documents
cover a single page-paced edit, a single ordered edit and a page-paced
burst with the [ordinary scalar guard](priority-consumption.md). Fresh
documents cover the single page-paced edit. Changes and repeats are
balanced across Low and High.

Both arms use the same [dense-only replay](priority-value-request.md)
markup and [immediate keyboard route](priority-immediate-reopen.md#keyboard-route).
Escape, Shift+Tab, Home or End, Tab and Enter run without intermediate
settlement or a page evaluation. Every dense change must publish before
the second opening counts. The probe checks visibility and listbox focus
after Enter, before the selection key. It does not test a key pressed
while native preparation is still pending.

The [entry fixture](../../../tools/cem-components/priority-open-chooser.mjs)
adds only the opening half of the earlier
[boundary experiment](priority-modal-boundaries.md). On the second
opening, after ordinary preparation and immediately before native
`showModal()`, it reads the owner's captured Priority value. If needed,
it calls the chooser's real silent setter, suppressing only the extra
render that setter would request. It reconciles the three retained
options' selected and active attributes and the listbox active descendant.
The untouched arm leaves the chooser to queued replay alone.

The [audit](../../../tools/cem-components/priority-entry-replay.mjs)
checks that the intervention preserves the original, owner revision, focus,
scroll offsets and request attribute. It verifies the silent slice update
and checks for extra work between the two samples. Native focus, Escape
and return, event batching, ordinary queued work and readiness stay in
place. There is no pair registration, return hook, extra wait, synthetic
input or production change.

## Outcomes

The main comparison reuses a document across 24 trials per profile.
The two 320px pilots exposed stale state at the start of 23/48 trials.
A separate comparison therefore loads a fresh document **before** each
trial in both arms. A new document keeps the normal setup and the same
timing between presses. The two comparisons measure different conditions.

| Document | Treatment | Aligned at admission | Lost changes | Redundant repeats | Both lists correct at settlement |
| --- | --- | ---: | ---: | ---: | ---: |
| Reused | Replay alone | 0/288 | 124/144 | 116/144 | 164/288 |
| Reused | Replay plus entry | 288/288 | 0/144 | 0/144 | 164/288 |
| Fresh | Replay alone | 0/96 | 45/48 | 44/48 | 51/96 |
| Fresh | Replay plus entry | 96/96 | 0/48 | 0/48 | 55/96 |

Every reconciled admission remained aligned at first focus, Shift on
Done and the selection key. Each change emitted one input/change pair
and each repeat stayed silent. All repeats ended aligned. Only 20/144
reused and 7/48 fresh changes ended aligned. The equal reused totals
hide different failures. Replay alone lost changes. With reconciliation
the owner kept every edit, but the two controls could still disagree.

The opening setup of the first dialog was already out of sync in 125
reused entry trials and one reused control. All fresh setups aligned.
The selected High row still clipped by 2 CSS pixels at the second
selection key in 142 reused and 46 fresh entry trials. This comparison
keeps the [scroll experiment](priority-entry-scroll.md) separate.

## What happened after publication

The [timing report](../../../tools/cem-components/priority-immediate-reopen-report.mjs)
matches the request revision to owner and dialog snapshots and the
chooser model assignment. A rollback requires the chooser to hold the
newly published value immediately before the older request changes it.

For example, in the first fresh Firefox 320px entry case the original
published Low at revision 3. The chooser admitted Low and published High
at revision 4. Before keyup, the model consumed request 3 and changed the
live selection from High to Low. A later value write restored High. A
settled check alone would miss that reversal.

| Changed endpoints with entry reconciliation | Reused / 144 | Fresh / 48 |
| --- | ---: | ---: |
| Live rollback before selection keyup | 12 | 1 |
| Live rollback after keyup and before Escape | 1 | 2 |
| Live rollback after Escape keydown | 6 | 2 |
| Stale chooser markers at settlement | 124 | 41 |
| Of those, no request attribute write | 106 | 36 |
| Original still showing the dense value | 15 | 3 |

All 19 reused and five fresh rollbacks recovered by settlement. Chromium
recorded four and two respectively, Firefox 15 and three. Six reversals
occurred in the burst setup. The ordinary scalar guard excludes explicit
requests. In every stale-original case the last observed original value
attribute before the dense edit already matched the final owner value.
There was no subsequent write to that attribute.

**The marker failures also need a separate explanation.** For every
changed endpoint the last chooser snapshot reaching the publication hook
contained the requested value. Markers stayed stale precisely when no
intervening chooser publication for the dense value was observed after
the entry patch. This correlation also held in fresh documents. Matching
render tokens to publication hooks cannot establish which DOM operations
ran. The fixture's direct marker writes may leave the retained plan out
of sync with the DOM.

## Reproduction

Use built dependencies and Playwright browsers. The commands below keep
strict failure logs and exit statuses. Run the reports separately for
fresh and reused documents. Omit `--fresh-reopen` and restrict the run to
the 320px single page-paced entry arm to reproduce the pilot setup.

```sh
out=$(mktemp -d)
for engine in chromium firefox; do
  for width in 320 1280; do
    for mode in single-page single-ordered burst-page fresh-page; do
      for arm in dense entry; do
        group=${mode%-*}
        pace=${mode#*-}
        set -- --candidate=dense-replay
        if [ "$group" = fresh ]; then
          group=single
          set -- "$@" --fresh-reopen
        fi
        if [ "$group" = burst ]; then
          set -- "$@" --consumption=guard
        fi
        if [ "$arm" = entry ]; then
          set -- "$@" --reconcile-entry
        fi
        path="$out/$mode-$arm-$engine-$width"
        status=0
        node tools/cem-components/priority-chooser-probe.mjs "$path" \
          "$engine" "$width" keyboard 8b55ac34 --trace-writes \
          --immediate-reopen --ps01="open-chooser-$pace" \
          --dense-return="$group" "$@" > "$path.log" 2>&1 || status=$?
        echo "$status" > "$path.status"
      done
    done
  done
done
for group in '[sb]*' 'fresh-*'; do
  node tools/cem-components/priority-immediate-reopen-report.mjs \
    --entry-audit "$out"/$group/immediate-reopen.json
  node tools/cem-components/priority-native-reopen-report.mjs \
    "$out"/$group/immediate-reopen.json
done
```

Local evidence under `dist/reports/priority-entry-replay-01/` keeps
576 reused cases, 192 fresh cases and 48 pilot cases separate. Each of
the 34 profiles saved 24 complete traces and exited 1. The strict checks
include the stale closed sample taken before reconciliation, visibility
and both settlement samples. All retained nodes survived and diagnostics
were empty. No earlier failures were replaced.

## Next step

Trace the chooser's retained marker updates in the disposable fixture.
For a changed endpoint with no dense request write, compare the last
published plan, the direct entry patch, the next plan and the actual
option and listbox attribute operations. Use intentional repeats and a
dense publication between the two edits as controls. This tests whether
the renderer considers a marker current after the fixture changed the
DOM outside its retained plan.

Keep the separate stale request reads, original control divergence and
High clipping open. The burst guard covers ordinary scalar writes only.
Stop before changing request precedence, the renderer or shared scheduling.
