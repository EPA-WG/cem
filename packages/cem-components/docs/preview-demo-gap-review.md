# Surface, media-preview and data-view demo-spacing review

This follows the [preview-family matrices](preview-spacing-pointer-evaluation.md)
and [rapid-tap selection diagnosis](surface-editing-diagnosis.md). Original raw
pointer failures, the intermittent media-preview pilot failure and independent
keyboard evidence remain separate from this layout repair.

## Ownership

The baseline contains 952 closed non-link candidate observations: 420 fields,
112 checkboxes and 420 radios. They belong to demo property controls, not the
projected surface inputs, iframe content or data-view tables. Surface's label
and class fields, media-preview's artifact-path/source-uri fields and truncated
checkbox, and data-view's four text fields/hidden checkbox need separation.
Crowded choices belong to surface tone, media-preview mode and data-view density.

The three property hosts now use existing `property-fields-host` grid gaps.
Those three radio groups use existing `property-options` columns. Their native
fieldset/legend/group semantics, values, ordering and bindings remain intact.
Other radio layouts retain their arrangement. No canonical dimensions or token
floors are enlarged.

All six utility paragraphs use `demo-link-group` to wrap and separate links;
middle-dot separators become whitespace. All anchor destinations, contents and
order match the baseline. The utility rows account for **1,260** of the original
1,512 closed link candidate observations.

The remaining **252** observations are sentence-embedded references in data-view
descriptions: cem-table and cem-source-editor on the property page, and cem-table
on the gallery page. These retain their prose layout and are classified
separately from utility navigation. This is an authored sentence-context
classification, not a blanket exemption for everything rendered inline. Other
component references have no recorded baseline spacing conflicts.

No shared CSS, component declarations, runtime code or theme tokens change.
Supplemental tooltips, canonical super-compact sizing, native scroll-region
ownership and iframe sandbox behavior remain unchanged. Modern Web Guidance's
`form-factor-adaptation` supports leaving space around controls and wrapping
existing navigation rows; the project's explicit density policy takes precedence
over generic target-size recommendations.

## Checks and reproduction

The pointer fixture now asserts clear non-link and grouped utility-link spacing
in closed and changed states. The same native editing sequence is retained,
including rapid tap/restore failures. A failed condition remains failed; the
collector reloads only for the next condition and does not retry it.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/preview-gap-pointer --previews --collect-failures
node tools/cem-components/text-reflow-probes.mjs dist/reports/preview-gap-spacing-1280 cem-surface,cem-surface-gallery,cem-media-preview,cem-media-preview-gallery,cem-data-view,cem-data-view-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/preview-gap-spacing-320 cem-surface,cem-surface-gallery,cem-media-preview,cem-media-preview-gallery,cem-data-view,cem-data-view-gallery --spacing-interactions --width=320
```

Full runs use fresh `preview-gap-{pointer,spacing}-{browser}-{width}` directories
under `dist/reports/`. Each matrix plans 1,008 conditions: six pages, two browsers,
two widths, fine/coarse input, seven theme/system schemes and three densities.
Parent text spacing does not cross iframe boundaries; frame activation and
sandbox checks are separate. No physical-touch or spoken-AT claim is made.

The Chromium narrow text-spacing pilot passes 18 conditions. The
pointer pilot records 67 passes and five rapid restoration failures in
`preview-gap-pointer-pilot`: Chromium coarse surface-gallery in all three
densities, and media-preview in compact/super-compact density. All are at 320px
in Light theme; both Firefox profiles pass. These are not counted as spacing
repair successes or discarded after later passing conditions.

## Results and next steps

All **1,008 pointer conditions** are collected: **966 pass and 42 fail**.
The failed configurations are identical to the baseline: Chromium coarse
surface-gallery restoration across both widths, all themes/system schemes and
all densities. Both Chromium processes exit 1; both Firefox processes exit 0.
Full raw failures remain in each batch's `observations.json`/`failures.json`;
`failure.json` keeps the last failed condition. Native-input acceptance is open.
The media-preview pilot failures remain retained despite passing full-run cases.

All **2,212 targeted closed candidate observations clear**: 952 non-link controls
and 1,260 utility links. Closed candidates fall from 2,464 to **252 separately
classified sentence-link observations**. Across the same 3,066 completed
changed-state observations, candidates fall from 9,079 to **588 sentence-link
observations**, clearing 8,491 targeted observations. Failed interactions do not
contribute a completed changed-state result; they remain failures rather than
being counted as successful spacing interactions.

All **3,752 closed and 16,016 changed-state super-compact non-link control
widths/heights** match the earlier matrix. All **3,752 compared initial preview
content-root dimensions** also match. Closed comparisons cover every
super-compact condition; changed/content comparisons cover matching successful
interactions. Intentional utility-link wrapping and positional changes are
excluded from the size claim. Evidence is summarized in
`dist/reports/preview-gap-verification.json`.

All **1,008 text-spacing conditions pass**, with **16,128 exact control
restorations**, zero restoration differences and **3,360 changed-state
observations**. Keyboard evidence remains separate from rapid pointer editing;
passing keyboard checks do not close native-input acceptance. Anchor identity,
module syntax, diff and Nx declarative architecture checks pass.

After this review, continue with tab, step and tree-item property/gallery checks.
Dedicated coverage remains 98/122 pages (24 remain). Preserve the rapid-tap
failure, separate keyboard evidence, earlier Firefox native-select failures and
physical-device/browser confirmation boundary. Do not introduce shared caret
recovery or silently change test cadence to close native-input acceptance.
Clear context after commit/push; resume from this report and `docs/todo.md`.
