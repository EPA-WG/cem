# MW-10 and MW-11 software verification

Reviewed 2026-12-25. This follow-up covers the open software routes in the
[122-page ledger](mw10-coverage-review.md) and the
[browser comparison](mw-browser-acceptance.md). The
[manual verification list](../../../docs/todo.md#manual-verification-on-devices-and-with-assistive-technology)
owns hardware and spoken output. Retain individual results for each input method.

## Density and target access

On the select, fieldset, timepicker, tabs and paginator property and gallery
pages, the tree gallery and the workspace property page, use **Example density**
above the content to enlarge existing controls. Normal is the default. The
tree property page already controls its own density. Six explicitly condensed
tree examples have a local **Use normal tree rows** option because a nested
density overrides its ancestor.

The page keeps the toolbar super-compact. On pages with the picker, the
surrounding density is normal. This distinction matters on a coarse pointer.
CEM applies Compact only on a fine pointer with hover and no coarse device.
A compact descendant of a super-compact toolbar would otherwise inherit its
zero coupling minimum. The browser tests check the inherited D2 minima of
3rem for Normal, 1.5rem for eligible Compact and zero for Super-compact.
The new controls use existing spacing, typography, coupling and contextual
foreground/background pairs. No new theme token or absolute CSS sizing floor
was added. At 320px with a doubled root, the tree, timepicker, tabs, workspace
and source-editor galleries reuse demo emergency wrapping for long text.

Priority now uses one listbox, including when the user changes density.
This eliminates the second state owner that could accept an edit against
stale values. The regression sends End, End, Up, Home, Home and Down without
intervening checks. Four changes must publish in order, each with one input
and one change event. The two repeats must be silent. The pointer comparison
also changes the selected value before switching density and checks the live
value and ARIA selection afterward. The [paired prototype](priority-ps01-review.md)
remains reproducible from revision `b773f8e7`. Its scheduling failures remain
separate. No paired handoff, synchronous rendering or keyboard replay was added.

The geometry comparison covered 12 pages × two engines × two pointer
profiles × two widths × seven theme/scheme settings × three densities.
Across the 672 normal-density conditions, every sampled enabled row or
action measured at least 48 CSS pixels in both dimensions at the default
16px root. This is the measured 3rem minimum. The test opens each relevant
popup once per width and density, then measures across themes. It keeps
the controls mounted and checks identity, including Priority's listbox.
The fixed-theme specimens retain their own theme.

The normal-size route addresses the task on these pages. It does not grant
a conformance exception for applications using dense controls. Preserve the
224 collection, 560 time-option, 392 vertical-tab, 3,192 condensed-tree,
112/168/84 paginator and 672 workspace observations in the original ledger.
For touch-critical application work, provide normal density on the same
controls, including popup owners. Check any explicit nested density separately.

## Native range inputs

The shared slider stays the default. The range capability publishes half
the normalized value interval as a number. CSS multiplies it by the actual
travel (inline size minus the themed thumb diameter). Each native thumb is
clipped only on the side facing the other thumb, up to their midpoint.
At equal interior values the two halves remain reachable. At the minimum
only the end can move, and at the maximum only the start can move. The
movable input gets the entire shared hit area there. The inputs retain
their own focus, drag behavior, keyboard handling, names, form data and reset.
The split layout and single sliders bypass the clipping rules.

The [midpoint audit](../../../tools/cem-components/slider-midpoint-report.mjs)
checked 168 profiles across Chromium and Firefox, 320px and 1280px,
seven theme/scheme settings, three densities and mouse or emulated touch.
All 714 mouse drags changed only the intended value. All 714 emulated taps
reached the intended input. All 1,344 keyboard moves passed. The playground
regression also checks both halves in LTR and RTL, shared endpoints, reset,
split tracks and input identity. The slider forced-color verification passed.

At equality an exact center is still one coordinate. Test each half to move
the corresponding value, or use **Use separate tracks** for two full targets.
A tap is not evidence of physical dragging. Keep the original
[shared-center misses](slider-adjacency.md), [incomplete packaged Firefox traces](slider-playgrounds.md)
and the first uncompiled-rule trial separate. In that trial the selectors
exceeded CEM's specificity budget. The final rules use `:where()` to stay
within it.

## Theme startup

The demo page renders a native Playground link and a labelled native Theme
selector in its first header render. The canonical switch takes over once
its trigger has the popup binding and a rendered glyph. A focused native
picker remains available until blur. Both routes use the existing storage
key. The native anchor includes its own visible text and decorative Unicode
glyph. No additional declaration, fetch, activation timer or Tab handler
is needed.

On the action and slider galleries in both engines and both workspace and
fresh package delivery, two immediate Tabs from link insertion reached
visible Playground and Change theme controls in all eight cases. Native
selection persisted through menu readiness. Reverse traversal returned to
the link, then Tab reached the menu button. Enter, Escape, Space and Dark
selection passed. The first fallback trial exposed the button on reverse
traversal while the native picker was focused. The corrected scoped rule
keeps the switch hidden for the duration of native focus. A stale archive
also reproduced the old skip before the playground transform ran. Keep
those observations and the [original failures](mw-browser-acceptance.md#theme-startup).
A final fresh package check also covered the select property page in both
engines. The slider gallery and select property passed again using the
staged HTML without unrelated worktree changes.

### Windows WebKit

A plain HTML calibration visited the button first, skipping the link.
With that native preference, the first Tab in the slider gallery reached
the native theme selector. The System option was selected immediately
and retained focus. In the recorded `web-both` visit, page and storage
publication was observed 18.7 seconds later. Selecting Dark through the
menu took 8.1 seconds to be observed at settlement. These times include
work in progress during startup. The earlier five-second assertions on
each of those transitions failed. Preserve both timings and both failures.
The test now captures native and published values separately, using the
runtime's settlement signal. It never postpones the first Tab.

The original link-first assumption failed on the action gallery and
the shorter startup bound expired on the slider gallery. Use the existing
120-second WebKit startup budget for the Windows run. The settled check
covered both menu entry keys, ArrowDown, Escape and focus return, split
range edits and reset, and automatic/plain/restored editor highlighting.
After writing both results, `web-controls2` kept its loopback listener
open with no browser child. The runner was stopped (255). The collector
now shuts the server down before awaiting the browser and reports a stalled
close separately from page results. The `web-controls3` repeat exited
successfully with identical traversal, menu, range, reflow and editor results.

## Native input

- In both engines and on both paginator pages, tap, Escape, Tab out, reverse Tab,
  Home and Tab changed the native and host values from 25 to 10. Reverse Tab,
  Down and Tab restored 25. All 168 comparisons passed. Restoring the page
  size does not imply restoring its page index. The 84 Firefox failures on
  [tap, Home and Enter](mw-browser-acceptance.md#firefox-paginator) remain.
- On Chromium, two taps followed by explicit Select All, typing and native
  undo passed 36 checks across the textarea, source editor and workspace
  property and gallery pages, both widths and three densities. The tests
  check retained identity, focus, replacement and restored text. This
  independent route makes no assumption about a double tap's caret or word
  selection. Keep the seven original and one later textarea failure, 15
  editor failures, 37 property and 42 gallery workspace failures and 17
  post-gap failures. The script-free reproductions still apply. No caret
  reset, default delay or synthetic selection was introduced.
- Keep [historical preview, command geometry and startup observations](mw10-coverage-review.md)
  separate from successful repeat and settled measurements.

## Retained incomplete runs

The 2,016 conditions above include separately recorded complete runs for
four page and input combinations. They did not all pass on one uninterrupted
attempt. The fine-pointer runs are in `all-*-mouse` and the coarse runs are
in `final-*`. Use the following comparisons alongside those files.

| Original observation | Separate complete run |
| --- | --- |
| Firefox tree gallery stayed at Compact at the five-second assertion in both pointer modes, after 14 samples each | `tree-fx` and `proof-fx` each completed all 42 conditions |
| Firefox select gallery showed a closed button after 28 coarse samples. A trusted click reached the button. An earlier run stopped after 14 samples | `focus-fx` and `proof-fx` each completed 42 conditions. The timeout trace does not establish the eventual state |
| Chromium paginator property startup failed with 40 failed requests including `ERR_NETWORK_CHANGED` | `proof-paginator` completed 42 conditions with no failed requests |

The isolated results do not establish the causes of the Firefox timeouts.
The collector now saves focus, click, revision and post-timeout settlement
data on recurrence. A concurrent demo import run also timed out reloading
Presentation on the slider and timepicker galleries. The serial check of both
galleries, the select property and tree gallery passed in source and package
output. Keep the original timeouts, pre-repair overflow, earlier stale
package and initial unsupported runner flag separately. No default input
delay, automatic retry or host network setting changed.

## Reproduction

Use a built workspace. For current package delivery run the component build
with its dependencies, including the playground and bundle transforms.
For Windows WebKit, use the [existing Windows setup](mw-browser-acceptance.md#reproduction)
and run `--startup cem-slider-gallery.html` and `--controls` separately.
Each output directory must be new. Run these commands from the repository
root. Repeat the browser commands with Firefox for the cross-engine routes.

```sh
yarn nx run @epa-wg/cem-components:build
yarn nx run @epa-wg/cem-components:verify-playgrounds -- --time-range-only --browser=firefox
yarn nx run @epa-wg/cem-components:verify-playgrounds -- --choices-only --browser=chromium
node tools/cem-components/slider-adjacency.mjs dist/reports/shared-hit --midpoint
node tools/cem-components/slider-midpoint-report.mjs dist/reports/shared-hit
runner=tools/cem-components/mw-browser-review.mjs
node "$runner" dist/reports/header-source chromium --startup cem-{action,slider}-gallery.html
node "$runner" dist/reports/header-package chromium --packaged --startup cem-{action,slider}-gallery.html
node "$runner" dist/reports/replacement chromium --touch --replacement cem-{textarea,workspace,source-editor}{,-gallery}.html
pages=(cem-{select,fieldset,timepicker,tabs,paginator}{,-gallery}.html cem-tree-gallery.html cem-workspace.html)
node "$runner" dist/reports/density-touch chromium --touch --engineering "${pages[@]}"
node "$runner" dist/reports/density-mouse chromium --engineering "${pages[@]}"
```

Local comparison files are under `dist/reports/mw-engineering-01`.
