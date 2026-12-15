# What delays immediate Priority reopening

**The dialog is waiting for its retained Priority chooser.** In all 150
misses, the fourth action reached the page while that listbox's
`whenRenderSettled()` call was pending. A changed chooser selection queued
its own render *before* the host published `input` and `change`. The
[modal entry hook](priority-modal-boundaries.md) runs after preparation,
too late to protect that action.

This is a trace of the isolated guarded candidate. The ordinary runtime,
native dialog preparation, dense original, normal-density chooser and
event batching are unchanged. PS-02 stays blocked.

## Changed and unchanged choices

The sequence edits the original, opens the dialog, chooses an option,
closes, edits the original again, then immediately reopens and tries a
fourth edit. The comparison refers to the choice in the first modal.

| First modal choice | Sequences | Passed | Fourth action outside the modal during the child wait | Median second child wait |
| --- | ---: | ---: | ---: | ---: |
| Changed | 148 | 2 | 146 | 64.8 ms |
| Unchanged | 64 | 60 | 4 | 0.4 ms |

All 212 second preparations directly awaited one declared descendant,
the chooser. The owner, dialog and original had separate work. None was
a second direct child wait. The durations above measure the chooser call
through resolution, including work that ran after an invocation was
superseded. They describe these headless runs and give no safe delay.

- **Changed.** All 148 edits requested a render inside the chooser's slice
  update. At reopening, 42 requests were queued and 106 had begun rendering.
  Two completed in time for the fourth edit. In all 146 misses the pending
  request at input matched the one originating from that edit.
- **Unchanged.** No selection update requested a render. In 60 cases the
  chooser was already settled. The other four requests came through the
  host mutation observer. Two batches included `value` and runtime template
  and revision attributes. Two contained only `data-cem-template-artifact-id`
  and `data-cem-data-revision`. Chooser edits alone cannot explain these.
- **No injected delay.** 111 of 112 changed choices and four of 64
  unchanged choices missed. Another 35 of 36 changed choices missed with
  owner, dialog or chooser work delayed separately. All 12 profiles
  completed and exited nonzero on their original interaction assertions.

## Which promise is pending

The [selection capability](../../cem-elements/src/lib/choice-select-capability.ts)
calls `setSlices` in `update` before dispatching either host event.
[The runtime](../../cem-elements/src/lib/cem-elements.ts) compares the
slices, queues a render for changed values and captures the owner's scalar
separately. Closing and updating the original do not retire the chooser's
work. On reopening, `prepareSurfaceBody` waits for the chooser's queued
promise or the active render promise. A queued promise adopts the render
it starts. Settlement rechecks for replacement work after awaiting the
render and stylesheets.

| Chooser stage at the 150 missed actions | Count |
| --- | ---: |
| Queued request, before rendering began | 41 |
| Retained update with a processing job active | 42 |
| Retained update outside the processing submission | 67 |

At input, all 150 still had the request identified at second preparation.
Three later switched to a newer request after a host mutation during a
delayed chooser render. No miss was observed solely in the subsequent
stylesheet settlement check. The retained update includes CSS and DOM
publication, so these measurements do not attribute all its time to the
worker. Across the full traces, 22 processing submissions rejected with
a superseded token. No child wait rejected or reported a runtime diagnostic.

In eight Chromium touch runs the missed tap hit the launcher again and
started a third preparation. The tracer pairs each wait with its own
completion by ID. A superseded preparation returning early does not show
that its child finished.

### One Chromium mouse trace at 320px

1. Selecting Low queued chooser request 29 at 24.2 ms, before the host
   input event. The original then changed to High.
2. Second preparation awaited request 29 at 47.0 ms. The intended chooser
   press reached the page at 49.0 ms.
3. Rendering began at 75.8 ms. Render promise 39 and its queuing promise
   29 resolved at 114.3 ms. Native opening began at 114.4 ms.
4. With the same starting choice and an unchanged modal choice, the second
   wait took 0.1 ms. The fourth action reached the chooser.

## Next decision

I recommend testing whether this static, explicitly paired chooser can
avoid requesting an extra full render for a selection-only edit while
keeping the queued pair update and every native preparation check.
This requires a separate experiment. A change to selection can also
affect active state, focus, scrolling and form state. Do not assume the
entire render can be dropped or treat runtime attribute changes as safe
to ignore. Keep the [Firefox focus issue](priority-modal-boundaries.md#original-ps-01-routes)
separate.

## Reproduction and limits

The [tracer](../../../tools/cem-components/priority-child-work.mjs)
observes the eager child scan, request and promise identities, slice and
mutation call sites, render stages, processing submissions and stylesheet
checks. It returns the original promises. The post-burst drain is outside
the scan. No waits, retries or screenshots are inserted between rapid
actions. Instrumentation and browser scheduling can affect outcomes.
Keep the earlier 145 changed-choice misses and the separate Firefox focus
failure intact. This run is additional evidence.

Use built dependencies and fresh directories. Run all profiles even when
one exits nonzero.

```sh
probe=tools/cem-components/priority-chooser-probe.mjs
out=$(mktemp -d)
for browser in chromium firefox
do
  for width in 320 1280
  do
    for input in fine coarse keyboard
    do
      node "$probe" "$out/$browser-$width-$input" "$browser" "$width" "$input" 9dd6fdc2 --ps01=trace-reopen
    done
  done
done
```

Local `dist/reports/priority-child-work-01/matrix-*/ps01.json` files
contain the ordered trace and each row's `childWork` summary. The two
earlier `pilot-*` runs lack full mutation attribution and are excluded.
All 212 summaries and 1,952 earlier verdicts reproduced from saved traces.
All 73 focused tests passed across event batching, native selection, native
surfaces, select, dialog and tooltip. Nx flagged two cached prerequisite
builds as flaky. These tests do not establish production acceptance.
