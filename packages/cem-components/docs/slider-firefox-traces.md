# Packaged Firefox slider event delivery

**The touch page received mouse events intended for the slider on the
other page.** This happened when both Playwright contexts shared one
Firefox launch. The mouse coordinates hit the intended input, and the
page scroll position and both input rows stayed fixed. Separate Firefox
launches kept the two event streams apart in the control runs.

This explains how the [packaged matrix](slider-playgrounds.md#browser-results)
can lose a press or a release. The original observations lack capture logs
from both windows, so their individual causes remain unconfirmed. Keep
the package audit red, the source pass separate and the [shared-track
finding](slider-adjacency.md) open. The [standard runner](#standard-runner-verification)
now launches Firefox twice. Application code, input handling and target
dimensions stay unchanged.

## Original observations

The three cases used Firefox 150.0.2, a 320 by 900 CSS px viewport and
super-compact density. The native input rows were 238 by 20 CSS px. The
original hit maps showed the intended thumb at each planned point.

| Theme and interval | Intended drag | Recorded on the mouse page |
| --- | --- | --- |
| Dark, 25/75 | End from (215, 519) | No press or edit, values stayed at 25/75 |
| Dark, 45/50 | End from (160, 519) | No press or edit, values stayed at 45/50 |
| Contrast Light, 100/100 | Start from (269, 449) | Press and three inputs, values reached 85/100, no release or change |

The later samples added no events. All 30 original mouse-only repeats
passed immediately. A fresh, separate mouse-only run using the ordinary
release check also passed all 30 attempts.

## How events were attributed

The [diagnostic](../../../tools/cem-components/slider-firefox-trace.mjs)
loads the existing archives from `dist/reports/slider-package-02/installed`.
All 2,223 installed files matched the five saved npm archives. The mouse
page uses the existing preparation, drag, and immediate and later sampling
paths. The concurrent page receives only keys and emulated taps.
Passive capture listeners in both windows record event targets, trust,
coordinates, hit tests, scroll offsets, input positions, focus and values.
No waits or retries were inserted between mouse commands. Instrumentation
itself can affect scheduling, so these counts are diagnostic observations.

The [offline report](../../../tools/cem-components/slider-firefox-report.mjs)
matches trusted mouse events on the touch page by time window and exact
integer coordinates. It keeps capture results distinct from the original
document-level observations. The first unexpected mouse event closely
followed a touch end on the sibling page. The clocks have limited precision,
so the evidence for routing is the matching coordinates and event sequence.

- **Missing press.** In `shared-02/mouse-23.json`, the mouse page hit
  start at (269, 449) and received the initial move. The touch page recorded
  `mousedown` at that point, then pressed moves at x = 258, 247 and 236,
  and `mouseup` at (236, 449). The mouse page never entered the active state.
- **Missing release.** In `shared-02/mouse-173.json`, the same drag
  reached 85/100. The start input remained active. The touch page recorded
  `mouseup` at (236, 449) and the mouse page received neither release nor
  change. The same pattern occurred on the Dark 25/75 end thumb at (247, 519).
- **Release hit versus delivery.** In four complete trials across
  `shared-03` and `shared-04`, the release coordinate was over a div while
  the native input received the trusted release. The final input changed
  the value by one step after mouseup and change followed. The report
  retains these geometric differences independently of event delivery.

## Comparison and limits

Each focused round exercises the three original points. Each narrow matrix
run includes 189 mouse drags and 231 taps. The concurrent tap count in
focused runs varies because the touch page runs until the mouse page ends.

| Firefox launches | Local runs under `dist/reports/slider-firefox-` | Completed drags | Missed press | Missed release after press |
| --- | --- | ---: | ---: | ---: |
| Shared, focused | `shared-01` to `shared-04` | 1,254/1,260 | 3 | 3 |
| Separate, focused | `isolated-01` and `isolated-02` | 600/600 | 0 | 0 |
| Shared, narrow matrix | `matrix-01` and `matrix-02` | 374/378 | 2 | 2 |
| Separate, narrow matrix | `separate-01` | 189/189 | 0 | 0 |

All ten incomplete actions had matching trusted events on the touch page.
For the five missing presses, that page received the press, three pressed
moves and release. For the five missing releases, it received the release.
All 15 unexpected presses and releases matched the mouse commands. No
such events appeared in either separate-launch control.

The 100/100 missing release reproduced twice in the focused cases. The
two original Dark missing presses did **not** recur at their exact points
in 420 shared-launch attempts per point. The 25/75 end thumb lost one
release instead. Missing presses occurred at 100/100 and in the 45/50
start-thumb routes in the wider set of densities. The original files cannot
show whether those earlier events reached the other page. These tests
cover automated Firefox input and do not establish a physical device issue.

## Standard runner verification

The [runner](../../../tools/cem-components/slider-browser-runs.mjs) starts
Firefox mouse and emulated touch concurrently in separate browsers. Chromium
still shares one launch. The release check runs Firefox mouse alone. A
[regression test](../../../tools/cem-components/slider-browser-runs.test.mjs)
holds the input jobs open to check concurrency, browser identity and cleanup.
The explicit shared-launch diagnostic remains available.

The fresh `dist/reports/slider-isolated-01` run checked all five saved
archives against the original SHA-256 manifest and unpacked them again.
All 2,223 installed files matched `slider-package-02` byte for byte.
The process log in `slider-isolated-01-process` records overlapping
Firefox launches with separate profiles and clean exits. No previous
profiles were copied. Drag commands, sampling and timing stayed unchanged.

| Firefox width | Profiles | Complete mouse drags | Emulated taps | Keyboard moves | Crossing checks |
| --- | ---: | ---: | ---: | ---: | ---: |
| 320px | 42 | 189/189 | 231/231 | 336 | 84 |
| 1280px | 42 | 168/168 | 210/210 | 336 | 84 |

All three previously incomplete routes recorded pointerdown, three input
events, pointerup and change in the immediate sample. The Dark endpoints
finished at 25/90 and 45/65. Contrast Light finished at 85/100.
Super-compact inputs remained 20px tall across both widths and input modes.

The independent [package audit](slider-playgrounds.md#browser-results)
passed across both engines with no incomplete trials or later samples.
Replaying the original package audit and both shared-launch matrix reports
still produced their original failures byte for byte. The isolated runs
establish successful automated delivery under this configuration. The
three original traces still lack evidence of where their events went.

## Reproduction

Use a fresh output directory for each run. For a full two-width run,
`--packages-from` uses the saved archives and their `SHA256SUMS` file.
Omit it to pack the working tree. Keep the original shared-track baseline
for the independent comparison.

```sh
node --test tools/cem-components/slider-browser-runs.test.mjs
d=dist/reports/slider-isolated-02
DEBUG=pw:browser node tools/cem-components/observe-process.mjs "$d-process" \
  node tools/cem-components/slider-adjacency.mjs "$d" --canonical --packaged \
  --packages-from dist/reports/slider-package-02
node tools/cem-components/slider-adjacency-report.mjs "$d" \
  dist/reports/slider-adjacency-01 package > "$d/audit.json"
```

For the paired diagnostic, the retained baseline supplies
the three cases and installed files. The focused modes cycle those cases.
The matrix modes run all 21 theme, scheme and density combinations at
320px, with the ordinary keyboard and pointer routes on both pages.

```sh
d=dist/reports/slider-firefox-check
node tools/cem-components/slider-adjacency.mjs "$d" --canonical --packaged \
  --trace-firefox dist/reports/slider-package-02 --peer=shared --rounds=100
node tools/cem-components/slider-firefox-report.mjs "$d" 100
```

Use `--peer=isolated` for the focused control. Use `--peer=matrix` or
`--peer=separate-matrix` without a round count for the two matrix modes.
A successful collection means the traces were written. The offline report
exits nonzero for incomplete mouse actions or mouse presses or releases
observed on the touch page. It never replaces an earlier result.
