# Source-editor demo spacing ownership review

All **1,400 initial-state** and **15,064 changed-state** candidate target
observations from the retained full pointer matrix are classified. Demo-owned
property controls and utility navigation account for **1,232 initial** and
**12,208 changed** observations. The remaining **168 initial** and **2,856 changed**
observations are links embedded in prose and remain separately recorded.

No candidate involves a source-editor editing surface. The inventory does not
justify changing canonical field, checkbox, radio or editor dimensions. No demo
markup, CSS, runtime behavior, tooltip, native input assertion or density token
changes in this review. Candidates have not been repaired or filtered out.

## Complete inventory

| Owner/category | Initial targets | Changed targets | Initial pairs | Changed pairs |
| --- | ---: | ---: | ---: | ---: |
| Property controls outside fieldsets | 700 | 3,500 | 672 | 3,360 |
| Property selection-direction options | 28 | 140 | 14 | 70 |
| Property utility navigation | 252 | 1,260 | 168 | 840 |
| Gallery utility navigation | 252 | 7,308 | 168 | 4,872 |
| Property prose links | 84 | 420 | 84 | 420 |
| Gallery prose links | 84 | 2,436 | 84 | 2,436 |
| Total | 1,400 | 15,064 | 1,190 | 11,998 |

Counts repeat targets across configurations and changed states; they are not
unique defects. The audit retains **1,904 initial** and **19,600 changed** directed
edges. A small target can flag a larger neighbor without a reciprocal conflict,
so each unordered pair is counted once without requiring symmetric edges.

The complete configuration set is **336 conditions**: two engines × two pages ×
two widths × two input profiles × seven theme/system-scheme combinations × three
densities. All retained pointer outcomes passed and all **5,712 returned changed
states** are audited. This is an offline review of those reports, not a new
interaction run or a conformance claim.

## Demo-owned repairs recommended next

The property page authors fields, its bound value textarea, four checkboxes and
two highlight radios as siblings inside its CEM-ML property content. The existing
`.properties` grid is on the declaration host; it does not provide the needed
separation between the produced controls. At super-compact, targets such as
label/aria-label occupy consecutive 19px-high labeled rows. Other pairs cross
field/textarea, field/checkbox and source-identity/highlight-option boundaries.
These are demo composition relationships, not internal component spacing.

Add the existing `.property-fields-host` class to the property declaration host
so shared demo CSS spaces its produced property controls. Preserve all slice
bindings, labels, source values, checkbox/radio
names and native control dimensions. Verify the resulting geometry, associated
label hit areas, overflow and editing restoration instead of assuming the shared
gap is sufficient. These candidates occur only in super-compact, across both
widths, engines, input profiles and all themes.

The only fieldset candidate is the `selection-direction` pair **none/backward**.
It appears in Firefox at 320px, super-compact, both input profiles and all themes;
the native inline options wrap into adjacent lines. Put those options in the
existing `.property-options` column wrapper while retaining the fieldset, legend,
radio group and bindings. The fit and dir groups have no candidate in this
inventory. Do not enlarge radio controls or add a canonical target floor.

Both pages' standalone utility paragraphs contain **Full examples and variation
matrix**, **Property playground**, and **Automated stories**, separated by dots.
Use `.demo-link-group` on these two paragraphs and remove the separator text,
retaining anchor contents, destinations and order, including existing self-links.
Their candidates occur only at 320px, across both engines/profiles and every
theme/density. Both pages already load shared demo CSS.

## Prose links stay separate

The paragraph beginning “This shared code editor powers the” embeds the
**cem-demo-element playground** and **components gallery** links in sentences.
Only the smaller components-gallery target is flagged; its playground-link
neighbor is larger. Keep that paragraph as prose. Do not convert it into a
utility group, remove its raw candidate observations, or extrapolate a blanket
exception to other link types. The earlier component-description links to
cem-textarea and cem-workspace contribute no candidate in these reports.

Modern Web Guidance's `form-factor-adaptation` guide distinguishes these cases:
“Links inside sentences are exempt.” Its “Leave enough space around controls”
guidance supports repairing demo composition. The explicit project super-compact
policy still owns zero zone/guard/halo floors; generic target-size recommendations
do not authorize increasing them. Rectangular measurements alone do not prove
actual hit-area or accessibility conformance.

## Reproduction and audit checks

```sh
node tools/cem-components/review-editor-spacing.mjs
```

The tool reads the four unchanged `editor-init-pointer-*` reports and current
source paragraphs. It validates the exact unique configuration set, passing
outcomes, state counts, target references, named owners and pair relationships.
Field/textarea identities use their associated labels, so changing bound source
text does not split one control into different owners. Fieldset metadata keeps
the selection-direction group distinct from top-level property controls.
Unknown targets or cross-owner pairs fail the audit. Negative calibration rejects
an unknown link owner and an attempted merge of prose and utility navigation.

`dist/reports/editor-spacing-ownership.json` retains per-group counts,
configurations, named pairs and link destinations. The audit module passes its
syntax check and `git diff --check` passes. Original reports, raw coarse-input
failures and independent keyboard evidence are unchanged.

## Next

Apply the demo property/option/link wrappers, then verify geometry and both
interaction matrices while preserving native dimensions and zero super-compact
floors. Retain prose candidates separately. The approved keyboard fixture already
passes [336 conditions](editor-native-selection-verification.md); that evidence
is not a fresh pass after a future markup change. Keep the earlier coarse-input
investigation open independently. Dedicated registration remains **119/122**;
workspace property/gallery and playground-index checks follow the editor work.
