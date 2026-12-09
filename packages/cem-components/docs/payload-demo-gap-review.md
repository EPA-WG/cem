# Tab, step and tree-item demo-spacing review

This follows the [payload-family matrices](payload-spacing-pointer-evaluation.md).
Raw fixture failures, earlier native-input failures and separate keyboard evidence
remain retained. This review changes demo layout and spacing assertions only.

## Ownership and repair

The baseline contains **616 closed property-field candidate observations**:
value, label and class on tab/step, plus value, icon, kind, label and class on
tree-item. Each field contributes 56 configurations. Existing
`property-fields-host` grid gaps now separate the three property pages' controls.
Native groups, labels, bindings, values and ordering remain intact.

All **1,512 closed link candidates** belong to the six utility rows: Full examples
and variation matrix, Property playground and Automated stories each contribute
504 observations. The rows now reuse `demo-link-group` wrapping/gaps; middle-dot
separators become whitespace. All six pages retain identical anchor destinations,
contents and ordering. Sentence-embedded references to cem-tabs, cem-stepper and
cem-tree retain their prose layout and have no baseline spacing candidates.
Canonical source links also have no recorded conflicts. No blanket inline-link
exemption is used to classify utility navigation.

No shared CSS, canonical component declarations, runtime or theme tokens change.
Supplemental tooltips and canonical super-compact dimensions remain unchanged.
Modern Web Guidance's `form-factor-adaptation` supports separating hit areas and
wrapping existing rows. The explicit project density policy takes precedence over
generic target-size recommendations; no new floors are introduced.

## Verification

Closed and changed-state pointer assertions now require clear non-link and grouped
utility-link spacing. Native activation/editing, disabled-step rejection and
public selection reset remain unchanged. Raw collection does not retry failed
conditions or replace native failures with successful keyboard evidence.

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/payload-gap-pointer --payloads --collect-failures
node tools/cem-components/text-reflow-probes.mjs dist/reports/payload-gap-spacing-1280 cem-tab,cem-tab-gallery,cem-step,cem-step-gallery,cem-tree-item,cem-tree-item-gallery --spacing-interactions --width=1280
node tools/cem-components/text-reflow-probes.mjs dist/reports/payload-gap-spacing-320 cem-tab,cem-tab-gallery,cem-step,cem-step-gallery,cem-tree-item,cem-tree-item-gallery --spacing-interactions --width=320
```

Fresh reports use `payload-gap-{pointer,spacing}-{browser}-{width}` directories
under `dist/reports/`. Each matrix covers 1,008 conditions: six pages, two engines,
two widths, fine/coarse input, seven theme/system schemes and three densities.
The original matrices remain untouched. Emulated coarse input does not establish
physical-touch or spoken assistive-technology acceptance.

All **1,008 pointer conditions pass**, with zero interaction failures. All four
browser/width batches exit 0. All **2,128 closed candidate observations** clear:
616 property fields and 1,512 utility links. Across **6,048 changed-state
observations**, all **15,232 candidate observations** also clear. No remaining
sentence-link or consuming-owner conflicts are recorded in this family; earlier
canonical-row findings remain separate acceptance work.

All **4,032 closed and 30,856 changed-state super-compact non-link control
widths/heights** match the original matrix. Comparisons exclude intentional
link wrapping and positional changes. Aggregate evidence is
`dist/reports/payload-gap-verification.json`.

The narrow pointer pilot passes 72 conditions across both engines and pointer
profiles in Light theme. The separate Chromium fine-pointer narrow spacing run
passes all 126 conditions across the seven theme/system combinations and three
densities.

All **1,008 text-spacing conditions pass**, with **18,816 exact control
restorations**, zero restoration differences and **4,872 changed-state
observations**. All four browser/width batches exit 0. Keyboard evidence remains
independent of pointer acceptance.

Anchor identity, module syntax, diff and Nx declarative architecture checks pass.
Raw earlier native-input failures and independent keyboard evidence remain
separate from this family's passing pointer result.

## Next

Continue with option, option-group and theme-switch property/gallery spacing and
pointer checks. Dedicated coverage remains 104/122 pages; 18 remain. Keep earlier
Firefox native-select and Chromium rapid-tap restoration failures open with
separate keyboard evidence. Clear context after commit/push and resume from
this report and `docs/todo.md`.
