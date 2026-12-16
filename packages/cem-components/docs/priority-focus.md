# Why Priority loses focus after Escape

**The original listbox takes focus back when a pending select render
finishes after the dialog closes.** Escape first returns focus to
“Larger priority choices”. The late focus call moves it to Priority.
Shift+Tab then goes one control farther back, so Home or End reaches
Reviewer. Firefox and Chromium both reproduced this sequence at 320 CSS
pixels. The investigation changes only the disposable probes.

## Cause

1. Home or End changes the dense original while it has focus. In the
   [shared select capability](../../cem-elements/src/lib/choice-select-capability.ts),
   `update()` sets `state.refocus` from the active element at edit time.
   The render stays queued.
2. Tab moves focus to the launcher and Enter opens the native dialog.
   The select's focusout handling deals with an expanded dropdown. It
   leaves the pending listbox flag set. The same-choice modal edit
   does not replace the original's pending focus request.
3. Escape closes the dialog and focus returns to the launcher. When
   `rendered()` runs for the original, its scalar path consumes the old
   flag and calls `control.focus({ preventScroll: true })`. The control
   is the same connected listbox. The call changes focus synchronously.
   No replacement needed focus repair.

The [trace](../../../tools/cem-components/priority-focus.mjs) records the
input epoch when the request is armed and when the rendered hook consumes
it. In the failing cases a focus event for the retained original occurs
inside that call, with the launcher active before it and the listbox active
afterwards. A trusted key event then reaches Reviewer. When the same call
runs while the dialog is modal, focus remains inside the dialog.

## Evidence

The Light profile uses the super-compact gallery and its normal-density
chooser at `b531fa89`. Counts below measure focus lost between launcher
return and Tab. The two browser columns each include both Low and High.

| Keyboard sequence | Firefox | Chromium |
| --- | ---: | ---: |
| Immediate Shift+Tab, no hold | 0/24 | 0/24 |
| Wait for outstanding work after Escape, no hold | 24/24 | 24/24 |
| Same wait on the gallery without instrumentation or pair hooks | 12/12 | 12/12 |
| Release original render while dialog is open | 0/4 | 0/4 |
| Release after Escape, before Shift | 4/4 | 4/4 |
| Release after Shift, before Tab | 4/4 | 4/4 |

The first two rows use the guarded fixture with the same rapid input
through Escape. Only the second waits for settlement before Shift+Tab.
The focus call followed launcher return by 40–106 ms in Firefox and
37.6–56.8 ms in Chromium in that run. These intervals vary with timing. The gallery check uses the built runtime
unchanged and observes DOM events only. Firefox gallery row 6 also sent
the earlier edit before the dialog opened. Keep that initial delivery
failure separate. The remaining 23 gallery rows reached the intended
modal option before Escape.

The controlled releases use the original queued preparation promise in
both the control and guarded paired fixture. They leave native opening,
return, focus and keyboard dispatch intact. All 16 post-close failures
and all 48 unheld settlement failures showed the same select call. All
eight open releases kept focus in the modal. The separate two-schedule
pilot remains recorded.

The earlier [boundary traces](priority-modal-boundaries.md#original-ps-01-routes)
recorded focus leaving the launcher 84 ms and 42 ms after return. In the
[selection-only trace](priority-selection-only.md#remaining-failures) it
left after 34 ms. One event occurred between Shift and Tab. These three
historical rows lack call-site data. Their event order matches the new
reproductions. No historical verdict changed.

The six existing keyboard profiles with focus tracing kept the reverse
edit on Priority in 88/88 rows. Only 72 complete sequences passed. Keep
14 immediate-reopen failures and two unreached chooser delays separate.
The [processing experiment](priority-processing.md), earlier presses
before the pair task and all other failures remain open. The six focused
regression suites passed 73 tests. Nx flagged cached prerequisites
`@epa-wg/cem-ml:build` and `cem_ql:build:wasm` as flaky.

## Next decision

Test a fixture-only guard before adopting any shared change. When another
live control owns focus at completion, discard the select's old request.
Verify genuine control replacement, continued keyboard use inside the
select, outside pointer and keyboard transfers, radio and dropdown focus,
native modal return and rapid reopening. Preserve native selection,
supplemental tooltips, dense sizing, normal batching, queued pair updates
and native readiness. No change to production focus policy is approved.

## Reproduction

Use built dependencies and fresh output directories. The probes write
raw rows and exit nonzero for failed sequences. Collect each profile
independently. The `focus-page` control uses no select module rewrite.

```sh
out=$(mktemp -d)
probe=tools/cem-components/priority-chooser-probe.mjs
for browser in firefox chromium
do
  for mode in focus-page focus-rapid focus-after-close focus-return focus-guarded
  do
    node "$probe" "$out/$browser-$mode" "$browser" 320 keyboard b531fa89 --ps01="$mode"
  done
  for mode in guarded guarded-reopen selection-reopen
  do
    node "$probe" "$out/$browser-$mode" "$browser" 320 keyboard b531fa89 --ps01="$mode" --trace-focus
  done
done
```

Local evidence is under `dist/reports/priority-focus-01/`. The comparison
uses `repeat-*`, `settlement-*`, `gallery-*` and `boundary-*`. The existing
profiles are `natural-*`. Replay matched all 248 new focus summaries,
including the separate `pilot-*` rows.
