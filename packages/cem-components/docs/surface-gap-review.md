# MW-10 surface gap ownership review

Follow-up to the [surface spacing/pointer matrix](surface-spacing-pointer-evaluation.md),
2026-12-06. The accepted scope preserves supplemental tooltips and canonical
super-compact sizing and stops before a canonical dialog spacing decision.

## Demo-owned changes

The dialog, dialog-shell and tooltip property islands now opt into the existing
`property-fields-host` grid. Tooltip property launchers share a
`demo-form-actions` wrapping row. The two dialog galleries' external launcher /
workflow-return pairs opt into `demo-control-group` on their existing interaction
scope. All three classes live in shared demo CSS and consume `--cem-gap-group`;
no duplicate CSS, component selector, new minimum size or theme token is added.

The change separates independent demo controls and preserves native form, focus,
reference and tooltip semantics. Inline prose links retain their existing layout.
The dialog's internal body and close control are deliberately outside this repair.

## Canonical boundary finding — subsequently resolved

Both `cem-dialog` and `cem-dialog-shell` apply `margin-block-end:
var(--cem-gap-related)` to `[part~=body]`. Their eager-body branch supplies that
wrapper; the named template-body branch projects the body without it. Runtime
observations confirm the template property example's direct children are the
heading, a materialized `cem-field` and the generated close button. The field
has no body part or end margin. The sampled Chromium super-compact input-to-close
vertical distance is 0.1875px (0px in Firefox), although `--cem-gap-related` resolves to 0.25rem.
The eager gallery branch has a real body wrapper and a computed 4px end margin.
Its form also contains Save, so its total input-to-close distance is not a
like-for-like estimate of that margin alone.

The asymmetry is body authoring, not a nonmodal-only styling rule. Presentation
mode alone does not explain the missing margin. Existing observations exercise
the template body in the nonmodal property example and eager body in the modal
gallery; they do not claim a fresh matrix of every materialization/presentation
combination. The declaration contains the same branch in both compatibility tags.

The subsequently accepted decision was to make the canonical dialog own a consistent body-to-close
boundary for eager and template bodies, using existing spacing tokens while
preserving content-sized controls and zero super-compact floors. The alternative
is explicit application/demo ownership of template-body end spacing, documented
as an authoring responsibility. A canonical change affects application dialogs,
materialization and projected content, so it is not included in this demo repair.
Do not silently choose a wrapper or change the shared materialization contract.
After the ownership decision, add focused eager/retain/dispose, projected-close,
form, focus and inherited-token regression coverage before changing the declaration.

## Reproduce

With the existing component/theme/runtime builds:

```sh
node tools/cem-components/target-spacing-probes.mjs dist/reports/surface-gap-geometry --surfaces --geometry-only
node tools/cem-components/target-spacing-probes.mjs dist/reports/surface-gap-pointer --surfaces --themes=light
node tools/cem-components/target-spacing-probes.mjs dist/reports/surface-gap-override --surfaces --geometry-only --themes=light --demo-gap=20
```

`--demo-gap=20` is a bounded evaluation-only inherited override on the gallery
content root, not production markup. Reports record the actual grid/flex gaps.
Pointer observations also record the native dialog's body wrapper, direct
children, body margin, inherited related-gap token and input-to-close distance.
The probe does not alter the dialog boundary or convert a geometric candidate
into an interaction failure/conformance verdict.

## Verification results

All final processes exit successfully in Chromium 148.0.7778.96 and Firefox
150.0.2. The canonical declarations, shared runtime and theme tokens are unchanged.

| Check | Conditions / observations | Outcome |
| --- | ---: | --- |
| Full-theme closed geometry | 1,008 conditions / 33,432 targets | No document overflow; zero non-link spacing conflicts |
| Super-compact geometry | 336 conditions / 9,744 compared controls | Zero floors; every compared native control height unchanged within 0.1px |
| Light pointer interactions | 144 conditions | Pass; 96 open dialogs and 48 tooltip-bound observations |
| Light text-spacing interactions | 144 conditions | Pass; 144 open states and 5,016 control restorations |
| Inherited group-gap override | 144 conditions / 144 layout observations | Every opted-in grid/flex gap is 20px; no document overflow |

The 2,100 former closed-page non-link conflict observations are cleared. The 756
inline-link candidates remain separately classified. The representative pointer
rerun retains 16 open close-button conflict observations; the prior full-theme
matrix's 112 observations remain historical evidence, not a fresh rerun. No
canonical boundary correction or conformance waiver is claimed.

The height comparison matches each super-compact page/configuration and target
order against the previous surface matrix. It compares native inputs, textareas
and buttons; layout widths and positions may change because these are demo
composition changes. It does not assert unchanged open-dialog geometry for every
presentation/materialization combination.

Reports: `dist/reports/surface-gap-geometry/`, `surface-gap-override/`,
`surface-gap-pilot/` (Chromium coarse), `surface-gap-pointer-chromium-fine/`,
`surface-gap-pointer-firefox/` and `surface-gap-spacing-{fine,coarse}-{1280,320}/`.
The declarative gate passes from cache; modified probe syntax and diff checks pass.

## Guidance and limits

The review used modern-web-guidance's `accessibility`, `css` and
`form-factor-adaptation` guides. Demo classes reuse established semantic tokens
and wrapping layouts. The user's explicit super-compact policy takes precedence
over a blanket minimum target size; the spacing-circle findings remain evidence
to classify, not an automatic conformance claim. No new focus, touch, ARIA or
supplemental-tooltip behavior is introduced.

The geometry matrix is distinct from the representative Light interaction rerun.
The prior full-theme interaction matrix remains historical evidence for unchanged
component behavior, not a newly repeated full-theme interaction pass. Emulated
coarse input does not establish physical touch, mobile keyboard or spoken AT
acceptance. Inline link candidates and the unresolved canonical body/close
boundary are not silently waived.


The user accepted canonical ownership after this review. The
[implemented boundary and verification](canonical-dialog-spacing-evaluation.md)
now clear the close-button candidates without changing the materialization
contract or super-compact heights. The earlier findings above are historical.
