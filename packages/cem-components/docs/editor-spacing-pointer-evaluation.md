# Source-editor spacing and pointer evaluation

The source-editor property/gallery pages now have dedicated text-spacing and
native pointer fixtures. Registration reaches **119/122 page compositions**;
workspace property/gallery and the playground index remain unregistered.
**Full all-theme acceptance is pending.** The narrow pilot exposes separate
native-input and geometry-restoration failures, retained without retries or
weakened assertions.

## Coverage and pilot results

The keyboard path reuses the enlarged-editor checks under line-height 1.5,
letter-spacing .12em, word-spacing .16em and paragraph spacing 2em. It checks
literal multiline editing, retained surface identity, long-line caret visibility,
undo/redo, blur persistence, bound property values, readonly/disabled/hidden states
and bounded editors. Changed-state reflow observations and computed spacing now
include the contenteditable controls. Removing overrides must restore authored
styles and control dimensions.

The independent pointer path uses native click or emulated tap to focus the bound
value field and each tested editor, then native text insertion and undo/redo.
It checks two-way binding, source restoration, readonly refusal and disabled tab
semantics. Gallery coverage includes all five authored theme sections, projected
labels, the bounded range example, HTML/CSS/query languages, disabled coloring and
unsupported language. The target inventory explicitly includes editor textbox
surfaces: one property editor and 17 enabled editable/readonly gallery editors.
Disabled controls remain excluded by the existing inventory rule.

The 320px Light-theme pilot spans two engines, two input profiles and three
densities on each page:

| Matrix | Result |
| --- | --- |
| Native pointer | 24 completed: 21 pass, 3 fail |
| Text-spacing/keyboard | 18 pass, 2 fail; 4 unrun after failures |
| Exact restorations in passing keyboard conditions | 570; 0 differences |
| Passing keyboard changed-state observations | 306 |
| Returned pointer changed-state observations | 321 |
| Initial pointer spacing candidates | 136 |
| Returned changed-state pointer candidates | 1,484 |

Candidates still need ownership review; neither inline links nor canonical
controls are automatically exempted by these counts. Failed pointer conditions
retain raw event evidence; their interrupted helper does not return its completed
changed-state list, so returned-state totals do not imply complete failed-state
coverage.

## Separate failures

Chromium coarse input fails on the gallery's final **Unsupported language** editor
in all three densities. Native activation focuses the surface, but replacing its
text leaves `{"title":"Unchanged source"}` unchanged. The assertion remains intact.
Both Chromium keyboard profiles pass all six pilot conditions; those keyboard
passes do not resolve the native pointer failure.

Firefox passes the three property conditions in each profile, then fails the
normal-density gallery restoration check. The **Incomplete CSS** editor restores
identical source and authored styles, but height changes from **132px to 128px**.
Each runner stops there; gallery compact/super-compact remain unrun. Do not label
those conditions passes or use the successful editing assertions to waive final
geometry restoration.

## Initialization investigation

A separate four-condition diagnostic reproduces Firefox's 4px height change with
and without text-spacing overrides. Initial shared `writeControl` appends a
terminal `<br>` after text ending in LF. Firefox native replacement restores the
same text without that node. Chromium native replacement uses break nodes and
preserves height. This is shared initialization behavior, not a demo gap.

A raw native probe also confirms why simply deleting the placeholder everywhere
would regress Chromium: Select All on `one\n\n` selects only `one\n` without it.
Firefox selects both terminal newlines without it. A collapsed Range at the text
end has no client rectangle in Chromium and has one in Firefox.

The follow-up diagnostic evaluates a focus-free probe using a temporary hidden,
connected plain `<pre>`. It records whether the terminal Range has a rectangle
and verifies that probing changes neither active element nor selection. In the
alternative initialization branch only, it removes the initial placeholder when
the probe says it is unnecessary. This is an isolated diagnostic; no runtime or
component source changes, edit-time DOM normalization, UA detection or production
probe have been introduced. The eight-condition follow-up checks both engines,
spacing on/off and current/alternative initialization. All native whole-source
selection and undo/redo checks pass; all four alternative cases restore height
exactly, while both current Firefox cases retain the -4px difference. A production decision and broader newline/CRLF,
readonly, hidden and supported-browser regression checks remain necessary.

## Evidence and reproduction

Original pilot evidence is in `dist/reports/editor-pointer-pilot` and
`editor-spacing-pilot-{chromium,firefox}-{fine,coarse}`, including failed-run logs.
`editor-restoration-diagnostic` retains the initial four-condition diagnosis.
`editor-initialization-undo-diagnostic` retains the eight-condition alternative
with native selection and undo checks; `editor-pilot-verification.json` summarizes
the pilot and diagnostic. Do not overwrite
these baselines when rerunning.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/editor-pointer-pilot \
  --editors --collect-failures --themes=light --widths=320
node tools/cem-components/text-reflow-probes.mjs dist/reports/editor-spacing-pilot-firefox-fine \
  cem-source-editor,cem-source-editor-gallery --spacing-interactions \
  --width=320 --representative --browser=firefox --pointer=fine
node tools/cem-components/editor-restoration-diagnostic.mjs \
  dist/reports/editor-initialization-undo-diagnostic
```

Omit `--themes=light` / `--representative` for all themes and run each engine at
1280px and 320px after resolving the initialization decision. Each complete matrix
will contain 336 conditions, including 112 super-compact. Existing canonical
floor checks still require zero super-compact zone/guard floors. Supplemental
tooltips, component styles and all earlier raw failures remain unchanged.

## Initialization follow-up

The approved [shared initialization repair](editor-initialization-repair.md) now
passes 120 LF/CRLF cases and both complete narrow keyboard batches. The fresh
pointer matrix passes 336 conditions; the earlier coarse-input failures above
remain preserved. Wide keyboard runs uncover a separately reproduced caret-return
failure, so keyboard acceptance remains incomplete. The earlier prototype
reports retain their original current/range-probe labels; the diagnostic now
compares explicit legacy-placeholder/current initialization on the repaired runtime.
