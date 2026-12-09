# Complete choice/theme matrices after the demo-gap repair

This verifies the [demo-gap repair](choice-theme-demo-gap-review.md) against the
[complete pre-repair baseline](choice-theme-complete-matrices.md). The original
partial runs, raw failures, interrupted files and independent keyboard evidence
remain unchanged. This checkpoint changes documentation only.

## Scope

Each matrix covers **1,008 conditions**: option, option-group and theme-switch
property/gallery pages; Chromium and Firefox; 1280px and 320px; fine and emulated
coarse input; Light/light, Dark/dark, Contrast Light/light, Contrast Dark/dark,
Projector/light, Native/light and Native/dark; normal, compact and super-compact.
No representative-only filters, diagnostic HTML overrides, input retries or
relaxed assertions are used. Remote fonts/network requests remain blocked.

The pointer matrix checks activation, editing, selection, storage, dismissal,
restoration and closed demo spacing. Open theme-menu geometry remains recorded
separately from closed/dismissed spacing assertions. The independent text-spacing
matrix checks keyboard interaction and exact restoration of control styles and
sizes. Tooltips, canonical controls, theme tokens and super-compact policy remain
unchanged.

## Reproduction and evidence

Run each browser/width combination in its own fresh directory:

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/choice-theme-gap-complete-pointer-BROWSER-WIDTH --choice-themes --collect-failures --browser=BROWSER --widths=WIDTH
node tools/cem-components/text-reflow-probes.mjs dist/reports/choice-theme-gap-complete-spacing-BROWSER-WIDTH cem-option,cem-option-gallery,cem-option-group,cem-option-group-gallery,cem-theme-switch,cem-theme-switch-gallery --spacing-interactions --width=WIDTH --browser=BROWSER
```

Actual output names substitute `chromium`/`firefox` and `1280`/`320`.
Atomic publication preserves the preceding complete snapshot if a write is
interrupted. Existing report directories are not reused. Aggregates are
`dist/reports/choice-theme-gap-complete-verification.json` and
`choice-theme-gap-complete-cardinality.json`.

## Results

All eight browser/width batches exit 0. Chromium **148.0.7778.96** and Firefox
**150.0.2** pass both widths and input profiles.

| Evidence | Complete result |
| --- | ---: |
| Pointer conditions | 1,008 passed; 0 failed |
| Text-spacing/keyboard conditions | 1,008 passed |
| Exact control restorations | 16,632; 0 changed |
| Super-compact conditions | 336 per matrix |
| Pointer changed-state observations | 11,928 |
| Text-spacing changed-state observations | 10,752 |
| Compared closed super-compact controls | 4,144; 0 size changes |
| Compared changed-state super-compact controls | 86,800; 0 size changes |

Cardinality verification confirms all 1,008 configurations exactly once per
matrix, with no missing or duplicate combinations. Super-compact comparisons
match native-control widths/heights against the same configurations and named
states in the pre-repair matrix. Positions and intentionally wrapping links are
not treated as invariant dimensions.

All **280 field and 1,260 utility-link closed candidates clear** across the full
matrix. The remaining **504 closed sentence-link observations** retain their
separate classification. There are no recorded candidates after theme-menu
dismissal. Open-menu/background intersections remain in the unfiltered raw
inventory:

| Changed-state target category | Candidate observations |
| --- | ---: |
| Fields | 0 |
| Grouped utility links | 392 |
| Other links, including prose references | 4,536 |
| Icon buttons | 2,352 |
| Theme-switch projected controls | 1,064 |

These counts include repeated states and background targets behind open popovers;
they are not counts of unique defects. The earlier independent 72-point menu-hit
diagnostic remains separate evidence, not a substitute for this pointer matrix.
No failed condition is reclassified through passing keyboard evidence.

The Nx declarative architecture gate passes (cached), and `git diff --check`
passes. No component, demo, stylesheet, token, runtime or test assertion changes
were needed in this rerun.

## Limits and next work

Rectangular candidates are repeated observations, not unique defects or automatic
conformance judgments. Preserve sentence-link classification and open-menu/
background intersections. The earlier Firefox native-select and Chromium rapid-
tap failures remain open alongside separate passing keyboard evidence. Emulated
coarse input does not establish physical-touch, virtual-keyboard or spoken-AT
acceptance.

Next add text-spacing and pointer checks for action,
icon-button and menu-item property pages. Dedicated registration remains
110/122 pages; 12 remain unregistered. Reconcile remaining ownership exceptions
before closing MW-10, then continue supported-host WebKit and physical-device/AT
work. Clear context after commit/push and resume from this report and
`docs/todo.md`.
