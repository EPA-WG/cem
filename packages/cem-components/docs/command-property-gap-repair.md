# Command-property demo gap repair

This implements the approved [24px demo separation minimum](command-property-gap-diagnosis.md)
after the [ownership review](command-property-spacing-ownership-review.md).
The shared opt-in `.demo-target-spacing` rule uses
`gap: max(var(--cem-gap-group), 24px)` on three containers: the action dimension
icon row and the icon-button Content alignment outer/RTL grids. Larger inherited
group gaps remain effective. The action row retains centered cross-axis alignment
and gains wrapping; both alignment grids retain their grid layout and RTL semantics.

The icon-button and menu-item utility paragraphs use the existing
`demo-link-group` wrapping/gap rule. Their link text, destinations and order are
unchanged; whitespace replaces the middle-dot separator. No canonical component,
token, native hit area or supplemental tooltip behavior changes.

Closed command-property inventories now assert clear non-link spacing and keep
grouped utility links measured. Pointer probes also assert clear spacing after
label edits, each radio change/restoration and final authored-state restoration.
Native-input assertions, timing and failure collection remain unchanged.

## Verification scope

Fresh final reports use `command-gap-final-*` under `dist/reports/`. They run
against the shared CSS implementation without the temporary diagnostic override.

- Geometry: all 504 configurations across three pages, both engines, 1280px/320px,
  fine/coarse profiles, seven theme/system combinations and all three densities.
- Focused pointer and text-spacing interactions: 72 configurations per matrix,
  with the same pages, engines, widths, input profiles and densities under Light.
  This is a focused repair check, not a replacement all-theme interaction matrix.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/command-gap-final-geometry-BROWSER --command-properties --geometry-only --browser=BROWSER
node tools/cem-components/target-spacing-probes.mjs dist/reports/command-gap-final-pointer-BROWSER-WIDTH --command-properties --collect-failures --browser=BROWSER --widths=WIDTH --themes=light
node tools/cem-components/text-reflow-probes.mjs dist/reports/command-gap-final-spacing-BROWSER-WIDTH-PROFILE cem-action,cem-icon-button,cem-menu-item --spacing-interactions --width=WIDTH --browser=BROWSER --representative --pointer=PROFILE
```

Final geometry passes **504/504 conditions**, with **zero spacing candidates**
and both browser processes exiting 0. All **35,784 non-utility target dimensions**
match the retained baseline, including **11,928 super-compact observations**.
Evidence: `command-gap-final-geometry-preservation.json`. Thus all 392 closed
non-link and 336 utility-link candidate observations from the baseline clear.

Fine spacing reports omit a profile suffix (the representative runner defaults
to fine); coarse reports end in `-coarse` and explicitly select that profile.

Focused pointer verification completes **72 unique conditions: 69 pass and three
fail**. Both Firefox batches and wide Chromium exit 0; narrow Chromium exits 1.
The three failures are icon-button coarse-input label restoration in all three
Light densities: expected `Run command`, received `Pointer commandRun command`.
They match the retained original symptom and are not retried. All **1,170
returned changed states** have zero spacing candidates. Failed conditions retain
raw assertions/events but do not return a complete changed-state inventory.

Text-spacing verification passes **72/72 unique conditions**, with **5,400 exact
control restorations**, zero restoration differences, **1,248 changed states**
and 72 specimen-region checks. All eight spacing batches exit 0. Each focused
matrix includes **24 super-compact conditions**; full geometry includes 168.
`command-gap-final-verification.json` records counts, unique coverage, comparisons
and failures; `command-gap-final-exits.json` records all 14 final batch exits.

All **5,112 closed non-utility target dimensions** in the focused pointer set
match, including 1,704 super-compact. Of **104,088 changed-state comparisons**,
104,084 match; four icon-button preview heights differ, including two of the
34,696 super-compact comparisons. They remain in the raw comparison evidence.
Do not claim complete raw changed-state dimension invariance.
Utility-link dimensions are deliberately excluded from preservation comparisons
because those links now wrap; their identity and order remain checked. Other
target dimensions are compared, with positions allowed to change with spacing.

## Preview transition diagnosis

The four raw height differences are:

| Engine / width / profile / density | State | Original / repaired height |
| --- | --- | ---: |
| Chromium / 1280px / fine / super-compact | direction restored | 19 / 35px |
| Chromium / 320px / fine / super-compact | direction restored | 19 / 35px |
| Chromium / 320px / fine / normal | image source restored | 56 / 83px |
| Firefox / 320px / coarse / normal | image source changed | 83 / 56px |

A separate diagnostic compares the original HTML/demo CSS from `67653d04` with
the repaired sources. It records immediate host/nested-icon attributes and
geometry, then measures after explicit runtime lifecycle completion. This is
geometry diagnosis with programmatic label setup, not native pointer-edit
acceptance. The initial diagnostic set density on the wrong boundary; its raw
output remains as `command-gap-transition-uncalibrated.json` and is excluded from
super-compact evidence. A second attempt correctly detected initial rendering
resetting that boundary to normal; its output remains in
`command-gap-transition-initialization-failure.json` and its log. The verified
diagnostic uses the established runner's initial module/render preparation, sets
the same content boundary, and asserts the zero super-compact coupling floor.

All **12 calibrated baseline/final settled-state comparisons pass**, including
six super-compact comparisons. The expected image/direction attributes also match.
Immediate samples retain the previous projection in both versions: restored row
height is 35px before settling to 19px, and restored default-glyph height is 56px
before settling to 83px. This supports classifying the four differences as
pre-settlement sampling rather than a changed final control size. Raw snapshots
are not rewritten or excluded, and this diagnostic does not establish full
changed-state invariance. Evidence: `command-gap-transition-diagnostic.json` and
its log. Native-input probe timing and assertions remain unchanged.

```sh
node tools/cem-components/command-gap-transition-diagnostic.mjs 67653d04
```

The declarative architecture gate passes (cached), module syntax checks pass,
invalid diagnostic arguments are rejected before browser startup, authored
anchor contents/destinations/order match, and `git diff --check` passes.

## Retained evidence and next work

The original 21 Chromium narrow coarse-input icon-button restoration failures
and earlier pilot failures remain in the original reports. The failed group-gap
attempt and interrupted interaction snapshots remain under `command-gap-*`
without the `final` prefix. Temporary 24px diagnostic geometry stays separate
from final implementation acceptance. Independent keyboard evidence does not
replace pointer acceptance; no caret workaround or retry is introduced.

The [separate settled/full-matrix follow-up](command-property-settled-verification.md)
now completes all 504 conditions in each matrix. Settled geometry and text spacing
pass; native pointer records 484 passes and 20 retained failures. Earlier failures,
raw geometry differences and keyboard evidence remain separate. Native input timing
is unchanged. Next add menu property/gallery and LTR/RTL navigation-page checks.
Dedicated registration remains 113/122 pages; source-editor, workspace and index
follow. Physical-device and AT acceptance remain separate.
