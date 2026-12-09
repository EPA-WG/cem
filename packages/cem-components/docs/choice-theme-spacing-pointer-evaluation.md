# Option, option-group and theme-switch spacing/pointer evaluation

This follows the [payload demo-gap review](payload-demo-gap-review.md). Six more
property/gallery fixtures bring dedicated spacing/target registration to
**110 of 122 pages**, with 12 remaining. Registration does not close the
remaining spacing inventory or earlier native-input acceptance failures.

## Coverage and boundaries

Option and option-group reuse the passive-content probe: payloads must remain
contained without independent roles or tab stops. Property checks edit and
restore labels, project content, round-trip selected/disabled metadata as
applicable, change direction and restore authored content. Option-group's
projected content retains its child option. Gallery checks activate the first
choice with native click/tap in all five authored theme owners, verify selection
and listbox focus, and retain disabled-sibling/group semantics. Disabled choices
are checked semantically; no forced activation is claimed. Independent keyboard
checks exercise Home/End and disabled-item skipping.

Theme-switch probes inspect all 38 visible gallery scopes (one on the property
page), checking trigger geometry, accessible name, six menu choices and selected
state. Native interaction covers the two interactive gallery specimens and the
property specimen. It selects all six themes, verifies menu closure, checked
state, local storage and focus return, retains the edited input's identity/value,
restores the original theme/input and verifies Escape dismissal. The restored
choice uses the same native pointer path. Open menus must fit the viewport.
Storage runs in isolated browser contexts; this batch checks writes and live
restoration, not persistence after a reload. Settling is scoped to the independent
theme owner, matching the existing keyboard fixture.

Text-spacing observations cover projected payloads, selected choices, each open
and selected theme state, and restoration. The existing keyboard interactions
remain separate from native pointer results. Native pointer activation followed
by keyboard text editing does not establish physical-touch, virtual-keyboard or
spoken assistive-technology behavior. Fixed gallery theme scopes retain their
authored boundaries while page theme/system scheme, width, density and input
profile vary across the matrix. Remote fonts/network requests remain blocked.

This batch changes test tools and evidence only: no component, runtime, demo
markup, shared CSS, tooltip, theme or density changes. Spacing candidates are
inventoried for a separate ownership review, not silently resolved by enlarging
canonical rows or excluding inconvenient targets.

## Reproduction and evidence

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/choice-theme-pointer --choice-themes --collect-failures
node tools/cem-components/text-reflow-probes.mjs dist/reports/choice-theme-spacing-1280 cem-option,cem-option-gallery,cem-option-group,cem-option-group-gallery,cem-theme-switch,cem-theme-switch-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/choice-theme-spacing-320 cem-option,cem-option-gallery,cem-option-group,cem-option-group-gallery,cem-theme-switch,cem-theme-switch-gallery --spacing-interactions --width=320
```

Fresh reports use `choice-theme-{pointer,spacing}-{browser}-{width}` directories
under `dist/reports/`. Each full matrix plans 1,008 conditions: six pages,
Chromium/Firefox, 1280px/320px, fine/coarse input, seven theme/system schemes and
three densities. `choice-theme-pointer-pilot` retains the Light/320px pilot;
`choice-theme-spacing-pilot` retains Chromium fine-pointer Light/320px spacing.
Failures keep native assertions and raw evidence; collection reloads only for
the next condition, never retrying a failure into a pass. Aggregate evidence is
`dist/reports/choice-theme-verification.json`.

## Retained failures and decision

Firefox's 1280px fine-pointer Light/normal spacing run stops at the first gallery
condition: returning by Tab/reverse-Tab from the retained input leaves the focused,
focus-visible Change theme trigger at top **-14.7167px**, bottom **41.2833px**.
The isolated `choice-theme-focus-firefox-wide` repeat retains the same failure
at initial, 100ms and 500ms samples. In
`choice-theme-focus-nearest-firefox-wide`, nearest scrolling moves it to
**0.2833–56.2833px** without changing focus. The diagnostic still fails the
original assertion; the intervention is evidence, not a passing acceptance case.
A demo-owned opt-in to the existing shared focus-reveal capability is proposed;
ownership was pending at this checkpoint. The subsequently approved demo-owned
repair and checked-state settlement diagnosis are recorded in the
[theme-switch follow-up](theme-switch-followup.md).

Firefox pointer runs also record a different failure in theme-switch-gallery:
a native theme choice updates the host's theme, but its menuitemradio remains
`aria-checked=false` through the assertion timeout. Raw event/assertion evidence
is retained in each pointer batch. This is not replaced by the passing pilot or
independent keyboard results, and no timing workaround is introduced.

## Results and next steps

The Chromium narrow text-spacing pilot passes all **18 conditions**. The narrow
pointer pilot passes all **72 conditions** with zero failures. The Nx declarative
architecture gate and modified-module syntax/diff checks pass.

**Full matrices are incomplete.** Work stopped at the requested focus-ownership
decision. The spacing files retain **685 unique passing conditions**, **9,398
exact restorations** and **6,034 changed-state observations**, including 17
independent Firefox wide/coarse conditions after the original wide/fine failure.
There are 323 planned spacing conditions without a pass, including the reproduced
focus failure. Interrupted processes' browser-closed errors are shutdown evidence,
not additional component failures.

Pointer logs retain three failure entries: Firefox fine-pointer theme-switch
gallery at Light/normal at both widths, plus Light/compact at 320px. The last
failure JSON files preserve the wide Dark choice and narrow Contrast dark choice
remaining unchecked after the host theme changes. Passing pilots do not close
these failures. Full interaction acceptance remains open.

Stopping the processes interrupted their final pointer-report rewrites. Original
truncated `observations.json` files are retained verbatim; separate
`observations.recovered-prefix.json` files contain **133 complete prefix rows**.
`interruption.json` records the recovery boundary and `run.log` preserves progress
and failures. These prefixes are not the full live-run totals and exclude the
later failed conditions; do not use their passing-only tally as acceptance.
Rerun full matrices after the decision/repairs rather than combining truncated
inventories into a coverage claim. Earlier spacing candidate totals from live
summaries are provisional and need refreshed complete evidence.

The [follow-up](theme-switch-followup.md) resolves focus-reveal ownership and
corrects the pointer fixture's premature nested-render completion boundary.
The subsequent [fresh complete matrices](choice-theme-complete-matrices.md)
pass all 1,008 pointer and 1,008 text-spacing conditions, with 16,632 exact
restorations. Next review this family's demo gaps,
utility links, consuming-owner targets and menu/background intersections
separately. After acceptance, add action, icon-button and menu-item property-page
spacing and pointer checks. The other uncovered pages are menu property/gallery, LTR/RTL menu
navigation, source-editor property/gallery, workspace property/gallery and index.
Preserve earlier Firefox native-select and Chromium rapid-tap failures, their
independent keyboard evidence and the physical-device confirmation boundary.
Resume from the follow-up and `docs/todo.md` after the repair checkpoint; retain
this original partial evidence without converting it into a full-matrix pass.
