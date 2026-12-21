# Revealing the Priority selection on immediate reopening

The [previous guarded comparison](priority-late-chooser.md) found High
clipped at the selection key in 160 of 168 High trials. This experiment
tests the [initial-entry calculation](priority-entry-scroll.md) on a
different route. The dense list has just published a change, the chooser
has been reconciled for reopening, and both request guards remain active.

## What the fixture changes

The [probe](../../../tools/cem-components/priority-reopen-scroll.mjs)
arms once at admission to the second opening. At the first trusted native
focus inside the modal it checks that the selected row, active marker and
active descendant agree. It measures the row against the list's client
area. Observe records the nearest vertical adjustment. Reveal applies it
to the list's `scrollTop` only when needed. It never sets focus, handles a
key, scrolls an ancestor or waits for a frame.

The audit compares both scroll axes on the page, dense list and all 17
ancestors of the chooser list, including the dialog. After close, hidden
descendants can report zero offsets, so the audit continues checking the
outside ancestors, page and original through ordered settlement. It checks
the selected row's bounds and computed outline alongside the live selection,
selected markers and active descendant. These are sampled DOM and layout
observations. Physical paint and spoken output remain separate.

The shipped gallery, runtime, native readiness, selection, focus return,
supplemental tooltips, sizing, event batching and queued work are unchanged.

## Keyboard results

Chromium 148.0.7778.96 and Firefox 150.0.2 ran in Light with reduced motion
at 900 CSS pixels high. Reused documents cover 320 and 1280 CSS pixels wide.
Fresh documents reload at 320px before each trial. The original stays
super-compact and the chooser stays normal density.

The first chooser edit retains the existing page wait. Escape, Shift+Tab,
the dense edit, Tab and Enter run without intervening settlement. After
the native dialog and listbox are ready, Home or End either changes the
selection or repeats the current endpoint. Rapid routes press Escape
immediately. Separate open-dialog controls wait for publication before
that Escape.

**The selected row was fully visible in all 240 reveal trials.** The
same counts held at first focus, after native opening, at listbox focus,
at the next key and at Home or End. The selected outline, active descendant,
selection markers and live value agreed. Each reveal of High moved the
list down exactly 2 CSS pixels. Low needed no adjustment.

| Reopening | Low visible | High visible | List adjustments | Late requests skipped |
| --- | ---: | ---: | ---: | ---: |
| Reused, observe | 48/48 | 0/48 | 0 | 6 |
| Reused, reveal | 48/48 | 48/48 | 48 | 0 |
| Fresh, reveal | 24/24 | 24/24 | 24 | 2 |
| Open-dialog control, reveal | 48/48 | 48/48 | 48 | 17 |

The page, original and ancestors stayed stationary across all 336 routes.
Every changed endpoint published once and all 168 repeats stayed silent.
The [late chooser guard](priority-late-chooser.md) protected eight edits
on rapid routes and 17 in open-dialog controls. All 201 current requests
were consumed normally. Neither control suffered a recorded reversal.
Both lists agreed at ordered settlement in all 336 trials. No retained
nodes were lost and no runtime diagnostics or page errors occurred.

## Return remains unresolved

Stationary scrolling does not establish that the dense original is ready
when focus returns to the launcher. The audit compares the original's
live selection and DOM markers to the captured owner value at each return.

| Launcher focus sample | Stale live selection | Only markers stale | Aligned |
| --- | ---: | ---: | ---: |
| First close, all routes | 0 | 308 | 28 |
| Second close, rapid changes | 120 | 0 | 0 |
| Second close, rapid repeats | 0 | 27 | 93 |
| Second close, open-dialog control | 0 | 0 | 96 |

All 14 profiles exited 1 on strict checks. Every closed chooser sample
was stale before entry reconciliation. The 120 stale returns to a changed
value occurred in both observation and reveal runs. Waiting for publication
before the last Escape changes the test conditions. Keep the original
rapid failures open.

## Controlled upward scroll

The [bottom-start checks](../../../tools/cem-components/priority-reopen-scroll-check.mjs)
use a separate native dialog. Before measurement they deliberately offset
the page, outer container, dense list and dialog. Low starts clipped by
2 CSS pixels at the top. Both engines kept the list at 4px in observe
and moved it to 2px in reveal. All four checks preserved the surrounding
offsets, focus and native Escape return. The full keyboard routes use the
browser's own starting offsets.

## Reproduction

Use existing browser builds and a new directory. Keep the nonzero strict
results alongside the independent visibility and request reports.

```sh
out=$(mktemp -d)
node tools/cem-components/priority-reopen-scroll-check.mjs
for engine in chromium firefox; do
  for width in 320 1280; do
    for profile in reuse-observe reuse-reveal open-reveal fresh-reveal; do
      if [ "$profile-$width" = fresh-reveal-1280 ]; then continue; fi
      set --
      case "$profile" in
        fresh-*) set -- --fresh-reopen ;;
        open-*) set -- --inspect-open ;;
      esac
      path="$out/$profile-$engine-$width"
      status=0
      node tools/cem-components/priority-chooser-probe.mjs "$path" "$engine" \
        "$width" keyboard 58d86813 --ps01=open-chooser-page --dense-return=single \
        --trace-writes --candidate=dense-replay --original-replay=guard \
        --late-chooser=guard --reopen-scroll="${profile#*-}" --correct-markers \
        --trace-markers --immediate-reopen --reconcile-entry "$@" \
        > "$path.log" 2>&1 || status=$?
      echo "$status" > "$path.status"
    done
  done
done
node tools/cem-components/priority-immediate-reopen-report.mjs \
  --entry-audit "$out"/*/immediate-reopen.json
node tools/cem-components/priority-original-replay-report.mjs "$out"/*/immediate-reopen.json
node tools/cem-components/priority-native-reopen-report.mjs "$out"/*/immediate-reopen.json
```

Local evidence is under `dist/reports/priority-reopen-scroll-01/`.
Earlier reports and all raw failures remain intact.

## Next step

Test fixture-only reconciliation of the dense original on the native
closing `beforetoggle` after close admission. Check both returns at the
launcher, immediate reverse navigation, changes and intentional repeats.
Keep the unpaired fixture, both request guards, marker checks, list-only
reveal and native cancellation. Stop before any shared change or
[scheduling decision](../../../docs/cem-paired-selection-contract.md#scheduling-constraint).
